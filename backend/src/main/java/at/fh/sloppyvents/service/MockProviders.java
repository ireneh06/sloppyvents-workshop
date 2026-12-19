package at.fh.sloppyvents.service;

import at.fh.sloppyvents.model.Event;
import at.fh.sloppyvents.repository.ListingRepository;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MockProviders {
    enum Outcome { SUCCESS, FAILURE, TIMEOUT }

    private final Outcome eventbrite;
    private final Outcome meetup;
    private final ListingRepository listings;

    MockProviders(@Value("${EVENTBRITE:success}") Outcome eventbrite,
                  @Value("${MEETUP:success}") Outcome meetup,
                  ListingRepository listings) {
        this.eventbrite = eventbrite;
        this.meetup = meetup;
        this.listings = listings;
    }

    public void publish(Event event) {
        publishTo("Eventbrite", eventbrite, event);
        publishTo("Meetup", meetup, event);
    }

    private void publishTo(String provider, Outcome outcome, Event event) {
        try {
            Thread.sleep(Duration.ofSeconds(5));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Publication interrupted.");
        }

        if (outcome == Outcome.FAILURE) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, provider + " rejected the event.");
        }

        listings.create(provider, event);
        if (outcome == Outcome.TIMEOUT) {
            throw new ResponseStatusException(HttpStatus.GATEWAY_TIMEOUT, provider + " did not reply in time.");
        }
    }
}
