package at.fh.sloppyvents.model;

import jakarta.validation.constraints.*;
import java.time.Instant;
import org.springframework.web.multipart.MultipartFile;

public record NewEvent(
        @NotBlank @Size(max = 120) String title,
        @NotBlank @Size(max = 5000) String description,
        @NotNull @Future Instant startsAt,
        @Min(1) @Max(100000) int capacity,
        @NotNull MultipartFile image) {}
