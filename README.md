# Tracker Maintenance

A web app for tracking equipment and its maintenance. A reporter opens a ticket when something is broken, a manager
assigns it to a technician, and the ticket is followed until a manager confirms the repair. Managers also plan recurring
maintenance. Every device has a QR code that opens a public page with its details and maintenance history.

This is a team project. The commit history shows who worked on what.

## Roles and features

| Role       | Screens                                                           | Can do                                                                                                          |
| ---------- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Admin      | Dashboard, Users, Tickets                                         | Create users and choose their roles, manage all tickets                                                         |
| Manager    | Dashboard, Equipment, Tickets, Maintenance Schedule, Maintenance History | Add, edit and delete equipment, show QR codes, assign and confirm tickets, plan maintenance               |
| Technician | My Tickets                                                        | Accept assigned tickets, add progress notes and photos, mark a ticket as completed or as impossible to repair   |
| Reporter   | My Tickets, Create Ticket                                         | Create tickets, add photos and comments, cancel a ticket                                                        |

- **Tickets** go from Pending to Assigned, In Progress, Waiting for Confirmation and Done. They can also end as Cancelled
  or Unresolvable. Assigning a ticket sets its due time: 24 hours for high priority, 48 for medium, 72 for low.
- **Maintenance schedules** repeat. Marking one as done creates the next one after the number of days in its cycle.
- **Notifications** are created when a ticket changes, when it is nearly or already overdue, and before planned
  maintenance. The UI shows them in the bell menu.

## Architecture

```
Browser
  |-- tracker_maintenance_ui        React Router 7, TypeScript, Tailwind CSS      port 3000
  |-- tracker_maintenance_service   Spring Boot 3.5, Java 21, REST and WebSocket  port 8081
        |-- PostgreSQL              Hibernate creates the tables at startup
        |-- S3-compatible storage   photos (Cloudflare R2 or AWS S3)
```

The browser calls the service directly. Users log in with a username and a password and get a JWT.
API documentation: <http://localhost:8081/swagger-ui.html>

## Prerequisites

- JDK 21 or newer (tested with 26). Maven is not needed, the wrapper downloads it.
- Node.js 20 or newer (tested with 24)
- PostgreSQL (tested with 18)

## Environment variables

Service: put these in `tracker_maintenance_service/.env`, or set them in the environment.

| Name                                             | Meaning                                                                                                                                       |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `DB_URL`                                         | JDBC address of the database                                                                                                                  |
| `DB_USERNAME`, `DB_PASSWORD`                     | Database login                                                                                                                                |
| `JWT_SIGNER_KEY`                                 | Secret that signs the login tokens. Use at least 64 characters: with a shorter key the service starts, but every login fails with error 500    |
| `APP_BASE_URL`                                   | Address of the UI, used for CORS and for the links in the QR codes                                                                            |
| `APP_R2_ACCESS_KEY_ID`, `APP_R2_SECRET_ACCESS_KEY` | Access key for the photo storage. If you have none, use any text. The service does not start when they are empty                            |
| `APP_R2_REGION`                                  | Optional. Region of the storage, `auto` by default                                                                                            |

These are optional too, but the service reads them only from the environment: `SERVER_PORT` (8081 by default), and
`CLOUDFLARE_R2_ENDPOINT`, `CLOUDFLARE_R2_PUBLICURL` and `CLOUDFLARE_R2_BUCKETNAME`, which replace the storage address,
public address and bucket from `application.yaml`.

UI: `VITE_API_BASE_URL` in `tracker_maintenance_ui/.env` is the address of the service as the browser sees it,
`http://localhost:8081` by default. It is built into the UI, so set it before `npm run build`.

## Run it locally

1. Create the database:

   ```bash
   createdb -U postgres tracker_maintenance
   ```

2. Start the service. In `.env`, fill in at least `DB_PASSWORD` and `JWT_SIGNER_KEY`:

   ```bash
   cd tracker_maintenance_service
   cp .env.example .env
   ./mvnw spring-boot:run        # Windows: .\mvnw.cmd spring-boot:run
   ```

   The first start creates the tables, the roles and a user named `admin`. The password of that user is in
   `ApplicationInitConfig.java`.

3. Start the UI in a second terminal:

   ```bash
   cd tracker_maintenance_ui
   npm ci
   npm run dev
   ```

4. Open <http://localhost:3000>, log in as `admin`, and create the other users on the Users page. If a page shows an error
   on the first visit, reload it: the development server is still preparing packages.

Optional, ten sample devices (after the first start of the service):

```bash
psql -U postgres -d tracker_maintenance -f tracker_maintenance_service/seed_devices.sql
```

Without real storage keys everything works except photos. An upload then answers "Failed to upload file to storage".

## Tests

```bash
cd tracker_maintenance_service
./mvnw test
```

There are five tests. One of them starts the whole application, so it needs the `.env` file and a running database, and it
creates the tables in that database. The other four run without either.

The UI has no automated tests. `npm run build` passes. `npm run typecheck` and `npm run lint` still report older problems.

## Deployment

`.github/workflows/deploy.yml` runs when a push to `main` changes the service or the UI. A change to only `.md` or
`.env.example` files does not start it. To start it by hand, open the Actions tab, choose the workflow, and run it on `main`.

1. It checks that the secrets below are set and that the server answers on port 22.
2. It builds both Docker images and pushes them to Amazon ECR.
3. It logs in to the server over SSH and runs `docker-compose pull` and `docker-compose up -d` in `/home/ec2-user`.
   The run fails if one of these commands fails.

| Needed in           | Name                                          | Meaning                                                                                                                             |
| ------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| GitHub secret       | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`  | IAM user that may push to ECR                                                                                                       |
| GitHub secret       | `EC2_HOST`                                    | Current public address of the server. It changes when the instance is stopped and started, unless it has an Elastic IP               |
| GitHub secret       | `EC2_SSH_KEY`                                 | Private SSH key of the user `ec2-user`                                                                                              |
| GitHub variable     | `VITE_API_BASE_URL`                           | Optional. Public address of the API, if it is not the one in the workflow                                                           |
| AWS                 |                                               | ECR repositories `tracker-be` and `tracker-fe`, port 22 open for GitHub, and an instance role that may read from ECR                |
| Server              | `docker-compose.yml`, `.env`                  | Both in `/home/ec2-user`, see below                                                                                                 |

There are two ways to prepare a server:

- **Database on RDS, photos on S3:** copy `docker-compose-remote.yml` to `/home/ec2-user/docker-compose.yml` and
  `.env.example` to `/home/ec2-user/.env`, then fill in `.env`.
- **Everything on one new machine:** paste `ec2-bootstrap.sh` into the User data field when you launch an Amazon Linux
  instance. It installs Docker, generates the passwords and starts PostgreSQL, the service and the UI. Afterwards set
  `APP_BASE_URL` and the `APP_R2_` keys in `/home/ec2-user/.env` and run `docker-compose up -d`.

The domain and HTTPS are set up outside this repository. If the check says that the server does not answer, look at the
instance, its address and its security group. The workflow itself is not the problem then.

## Known limits

- `POST /api/users` needs no login and accepts any role, so anyone who can reach the service can create an admin. Fix this
  before you put the service on the internet.
- The password of the first admin is in the source code, and there is no screen or endpoint to change a password.
- The UI does not renew the login, so you have to log in again after about six minutes.
- The Reports page (manager) and the System Settings page (admin) are empty.
- The UI loads its font and the script for live notifications from public CDNs.
