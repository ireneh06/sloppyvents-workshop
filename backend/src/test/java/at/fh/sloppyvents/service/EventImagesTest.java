package at.fh.sloppyvents.service;

import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.mock.web.MockMultipartFile;

import static org.junit.jupiter.api.Assertions.*;

class EventImagesTest {
    @TempDir Path directory;
    private EventImages images;
    private Path uploads;

    @BeforeEach
    void setup() throws IOException {
        uploads = directory.resolve("uploads");
        images = new EventImages(directory.resolve("posters").toString(), uploads.toString());
    }

    @ParameterizedTest
    @CsvSource({"jpeg, poster.png, jpg", "png, poster.jpg, png"})
    void extensionMatchesImageContent(String format, String originalName, String extension) throws IOException {
        byte[] content = imageBytes(format);
        var file = new MockMultipartFile("image", originalName, "application/octet-stream", content);

        String filename = images.save(file);

        assertTrue(filename.endsWith(".original." + extension));
        assertArrayEquals(content, Files.readAllBytes(uploads.resolve(filename)));
        assertTrue(images.render(filename).length > 0);
        images.remove(filename);
        assertFalse(Files.exists(uploads.resolve(filename)));
    }

    @Test
    void existingUploadsWithoutAnExtensionStillRender() throws IOException {
        Files.write(uploads.resolve("previous.original"), imageBytes("jpeg"));
        assertTrue(images.render("previous.original").length > 0);
    }

    private byte[] imageBytes(String format) throws IOException {
        var output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(32, 16, BufferedImage.TYPE_INT_RGB), format, output);
        return output.toByteArray();
    }
}
