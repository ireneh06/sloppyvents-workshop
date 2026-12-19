package at.fh.sloppyvents.model;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record Signup(
        @NotBlank @Size(max = 80) String name,
        @NotNull @Valid Credentials credentials) {}
