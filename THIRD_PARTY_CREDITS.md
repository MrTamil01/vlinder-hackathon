# Third-party credits

TrustGrid uses the projects below. Frontend versions and declared licenses are from the installed package metadata and `package-lock.json`; Python versions and license metadata are from the installed distributions and `agents/requirements.txt`. Java versions are Spring Boot BOM-managed. Check the exact resolved artifact notices before redistribution, especially for database drivers and transitive dependencies.

## Frontend

| Project | Resolved version | Declared license | Upstream credit |
|---|---:|---|---|
| React and React DOM | 19.3.1 | MIT | [React](https://github.com/facebook/react), [license](https://github.com/facebook/react/blob/main/LICENSE) |
| Vite | 8.4.2 | MIT | [Vite](https://github.com/vitejs/vite), [license](https://github.com/vitejs/vite/blob/main/LICENSE) |
| Tailwind CSS and Vite plugin | 4.3.5 | MIT | [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss), [license](https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE) |
| Radix UI React dialog/select/slot/tabs | 1.3.4 / 2.4.4 / 1.5.3 / 1.2.4 | MIT | [Radix UI](https://github.com/radix-ui/primitives) |
| React Router | 7.18.7 | MIT | [React Router](https://github.com/remix-run/react-router) |
| Lucide React | 0.468.0 | ISC | [Lucide](https://github.com/lucide-icons/lucide) |
| Sonner | 2.0.8 | MIT | [Sonner](https://github.com/emilkowalski/sonner) |
| class-variance-authority | 0.7.1 | Apache-2.0 | [CVA](https://github.com/joe-bell/cva) |
| clsx / tailwind-merge | 2.1.1 / 3.7.3 | MIT | [clsx](https://github.com/lukeed/clsx), [tailwind-merge](https://github.com/dcastil/tailwind-merge) |
| Vite React plugin | 6.3.1 | MIT | [@vitejs/plugin-react](https://github.com/vitejs/vite/tree/main/packages/plugin-react) |

## Backend and persistence

| Project | Version source | Upstream credit and license information |
|---|---|---|
| Spring Boot, Spring Framework, Spring Security, Spring Data, Spring Session | Spring Boot parent/BOM 3.5.16 | [Spring Boot](https://github.com/spring-projects/spring-boot), [Apache License 2.0](https://github.com/spring-projects/spring-boot/blob/main/LICENSE.txt); each resolved Spring artifact carries its notice. |
| Hibernate ORM | Managed by Spring Boot BOM | [Hibernate ORM](https://github.com/hibernate/hibernate-orm), [upstream license](https://github.com/hibernate/hibernate-orm/blob/main/LICENSE.txt). |
| Flyway Core and MySQL database module | Managed by Spring Boot BOM | [Flyway](https://github.com/flyway/flyway), [Apache License 2.0](https://github.com/flyway/flyway/blob/main/LICENSE). |
| MySQL Connector/J | Managed by Spring Boot BOM | [MySQL Connector/J](https://github.com/mysql/mysql-connector-j); consult the license and notices shipped with the resolved artifact. |
| H2 database (test scope) | Managed by Spring Boot BOM | [H2 Database](https://github.com/h2database/h2database); consult the exact artifact's license notice. |
| Redis server image | Redis 7.4 Alpine in `compose.yaml` | [Redis](https://github.com/redis/redis); use the version-specific license and notices shipped with the image. |

## Agent service and test tools

| Project | Resolved version | Declared license | Upstream credit |
|---|---:|---|---|
| FastAPI | 0.166.0 | MIT | [FastAPI](https://github.com/fastapi/fastapi), [license](https://github.com/fastapi/fastapi/blob/master/LICENSE) |
| LangGraph | 1.3.1 | MIT | [LangGraph](https://github.com/langchain-ai/langgraph) |
| Uvicorn | 0.56.0 | BSD-3-Clause | [Uvicorn](https://github.com/encode/uvicorn) |
| HTTPX | 0.29.0 | BSD-3-Clause | [HTTPX](https://github.com/encode/httpx) |
| pytest | 8.4.2 | MIT | [pytest](https://github.com/pytest-dev/pytest) |

The authoritative dependency inventories are `package-lock.json`, `agents/requirements.txt`, and `backend/pom.xml` with the Spring Boot BOM. This file credits direct application dependencies; transitive dependencies retain their own upstream notices and are not relicensed by TrustGrid.
