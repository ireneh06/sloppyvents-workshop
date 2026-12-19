# Sloppyvents · Scale Up workshop

Find events at FH Hagenberg, book a seat or publish an event. Use fictional details on your own machine.

Use [mise](https://mise.jdx.dev/getting-started.html) to start the app. Angular runs locally. Docker runs Spring Boot and MySQL in separate containers. Each starts with a limit of 1 CPU and 1 GiB of memory.

## Before you start

1. Install and start [Docker Desktop](https://docs.docker.com/get-docker/) with Docker Compose v2.20.2 or newer. On Linux, Docker Engine with the [Compose plugin](https://docs.docker.com/compose/how-tos/install/) also works.
2. Open a terminal and [install mise](https://mise.jdx.dev/getting-started.html). On Windows, use [WSL 2 with Docker integration](https://docs.docker.com/desktop/features/wsl/) and install mise inside WSL.
3. Extract `sloppyvents-starter.zip` completely. On Windows, extract it in your WSL home directory. Open the **`sloppyvents`** folder in your editor. Run every command from this folder, where you see `compose.yaml`, `mise.toml`, `backend/` and `frontend/`.

Leave ports 4200, 8080, 8081, 13318 and 5665 free. If you have an older copy of Sloppyvents running, stop it from its project folder with `mise run stop` first.

Check that Docker shows both a client and a server, and that Compose and mise print their versions.

```sh
docker version
docker compose version
mise --version
```

## Set up the project once

Connect to the internet for the first setup and review [mise.toml](mise.toml) before trusting the project.

```sh
mise trust
mise install
mise run setup
```

Mise installs Node 24, k6 and Java 21 for local unit tests. Setup starts MySQL, installs the frontend packages and builds the Spring Boot image. The Docker build runs the Java tests. The project includes the Maven wrapper, database scripts and event posters.

## Start the app

Keep Docker running. Start the app and leave the terminal open.

```sh
mise run dev
```

Wait for Angular to print its local URL and Spring Boot to print `Started Sloppyvents`. Open [Sloppyvents](http://127.0.0.1:4200).

Use a separate terminal in the same folder. Both containers should show `healthy`. Then check the database.

```sh
docker compose ps
mise run check
```

A fresh database shows **15 upcoming events, 300 users and 972 registrations**.

Angular reloads when you save a file. After editing Java, press Ctrl+C in the app terminal and run `mise run dev` again. Docker rebuilds the backend from your saved files. Sign in again after a restart.

Ctrl+C stops Angular and Spring Boot. MySQL stays running. When you finish, run `mise run stop` to shut down the project. Docker keeps the database and uploaded files in named volumes.

## Check your setup

1. Open [Sloppyvents](http://127.0.0.1:4200). On a fresh setup, **Upcoming events** shows 15 illustrated events.
2. Search for **Movie Night**, open **Kinoabend** and click **Sign in to register**.
3. Use **student1@example.test** with password **workshop**. Click **Register**.
4. Refresh the page. You should still see **You’re registered**.
5. While signed in, select **Create event**, choose a future date and upload `posters/cinema.jpg`. Keep the page open until the new event appears. The two publishing platforms are simulated locally.

## Test and reset

Use a separate terminal for these commands. Keep `mise run dev` running during browser tests.

| Command | What it does |
| --- | --- |
| `mise run unit` | Run Java tests without the servers. |
| `mise run test` | Install Chromium if needed, then test the app and API. Use the campus dataset and default provider settings. This adds an account, a screening and bookings. |
| `mise run check` | Show database totals, attendance, seats and listings. Inspect any row marked **CHECK**. |
| `mise run reset` | Restore 15 upcoming events, 300 users and 972 bookings. |

**Reset replaces all four tables in the local database**, including schema changes. Sign out and stop the app before resetting. Restart with `mise run dev` afterwards. Uploaded files remain in the Docker volume.
