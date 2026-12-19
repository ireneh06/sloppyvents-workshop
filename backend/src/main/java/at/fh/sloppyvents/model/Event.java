package at.fh.sloppyvents.model;

import java.time.Instant;

public record Event(long id, String title, String description, Instant startsAt,
                    int capacity, int remainingSeats) {}
