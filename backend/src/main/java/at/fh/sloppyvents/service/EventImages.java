package at.fh.sloppyvents.service;

import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.*;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import javax.imageio.ImageIO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
public class EventImages {
    private final Path posters;
    private final Path uploads;

    public EventImages(@Value("${campus.posters}") String posters, @Value("${campus.uploads}") String uploads)
            throws IOException {
        this.posters = Path.of(posters);
        this.uploads = Files.createDirectories(Path.of(uploads));
    }

    public String save(MultipartFile file) {
        String extension = validatedExtension(file);
        String filename = UUID.randomUUID() + ".original." + extension;
        try {
            file.transferTo(uploads.resolve(filename));
            return filename;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private String validatedExtension(MultipartFile file) {
        try (var stream = file.getInputStream(); var input = ImageIO.createImageInputStream(stream)) {
            var readers = ImageIO.getImageReaders(input);
            if (readers.hasNext()) {
                var reader = readers.next();
                try {
                    reader.setInput(input);
                    String format = reader.getFormatName();
                    long pixels = (long) reader.getWidth(0) * reader.getHeight(0);
                    if (format.matches("(?i)png|jpeg") && pixels <= 16000000 && reader.read(0) != null) {
                        return format.equalsIgnoreCase("jpeg") ? "jpg" : "png";
                    }
                } finally {
                    reader.dispose();
                }
            }
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot read this image.");
        }
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choose a JPEG or PNG up to 16 megapixels.");
    }

    public void remove(String filename) {
        try {
            Files.deleteIfExists(uploads.resolve(filename));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public byte[] render(String filename) {
        Path directory = filename.contains(".original") ? uploads : posters;
        Path file = directory.resolve(filename);
        if (!Files.isRegularFile(file)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Image unavailable.");
        }

        try {
            BufferedImage original = ImageIO.read(file.toFile());
            double scale = Math.min(1, 960.0 / Math.max(original.getWidth(), original.getHeight()));
            int width = Math.max(1, (int) (original.getWidth() * scale));
            int height = Math.max(1, (int) (original.getHeight() * scale));
            var resized = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
            var graphics = resized.createGraphics();
            graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
            graphics.drawImage(original, 0, 0, width, height, null);
            graphics.dispose();

            var output = new ByteArrayOutputStream();
            if (!ImageIO.write(resized, "webp", output)) {
                throw new IllegalStateException("WebP writer is unavailable.");
            }
            return output.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
