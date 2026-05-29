# RavenDB
## 3. Installation & Setup (RavenDB Studio)

This chapter covers getting a RavenDB server running on your platform of choice, walking through the **setup wizard**, and orienting you inside **RavenDB Studio**, the built-in web management interface.

### Ways to Run RavenDB

| Method            | Best For                                            |
|-------------------|-----------------------------------------------------|
| **Docker**        | Local development, CI, containers, Kubernetes.      |
| **Native package**| Linux/Windows/macOS server installs.                |
| **RavenDB Cloud** | Fully managed, no ops; pick AWS/Azure/GCP region.   |
| **Embedded**      | Run inside a .NET app via `RavenDB.Embedded`.       |

### Quick Start with Docker

The fastest way to get a development server:

```bash
docker run -d \
  --name ravendb \
  -p 8080:8080 \
  -p 38888:38888 \
  -e RAVEN_Setup_Mode=None \
  -e RAVEN_License_Eula_Accepted=true \
  -e RAVEN_Security_UnsecuredAccessAllowed=PrivateNetwork \
  ravendb/ravendb:latest
```

- Port **8080** is the HTTP/Studio endpoint.
- Port **38888** is the inter-node **TCP** port used by clustering and subscriptions.
- `Setup_Mode=None` skips the wizard and runs **unsecured** — acceptable for local dev only.

Open `http://localhost:8080` in a browser to reach Studio.

For persistence, mount volumes:

```bash
docker run -d --name ravendb \
  -p 8080:8080 -p 38888:38888 \
  -v ravendb_data:/opt/RavenDB/Server/RavenData \
  -v ravendb_config:/opt/RavenDB/config \
  ravendb/ravendb:latest
```

### Native Install (Linux)

```bash
# Download and extract the server bundle
wget https://daily-builds.s3.amazonaws.com/RavenDB-7.2-linux-x64.tar.bz2
tar -xjf RavenDB-7.2-linux-x64.tar.bz2
cd RavenDB

# Interactive installer (registers as a service, runs setup wizard)
./run.sh
```

On Windows, download the `.zip`, extract, and run `run.ps1` or `Setup.exe` to install as a Windows Service.

### Docker Compose

```yaml
services:
  ravendb:
    image: ravendb/ravendb:latest
    ports:
      - "8080:8080"
      - "38888:38888"
    environment:
      - RAVEN_Setup_Mode=None
      - RAVEN_License_Eula_Accepted=true
      - RAVEN_Security_UnsecuredAccessAllowed=PrivateNetwork
    volumes:
      - ravendb_data:/opt/RavenDB/Server/RavenData
volumes:
  ravendb_data:
```

### The Setup Wizard

For anything beyond local dev, run the **Setup Wizard** (the default `Setup_Mode` when not overridden). It walks you through one of three secure modes:

| Mode                       | What It Does                                                                 |
|----------------------------|------------------------------------------------------------------------------|
| **Let's Encrypt**          | Provisions a free certificate and a `*.ravendb.community`-style domain. Easiest path to a fully secure, HTTPS cluster. |
| **Own Certificate**        | You supply a `.pfx` certificate for your own domain.                          |
| **Unsecure**               | HTTP only, no authentication. Dev/isolated networks only.                    |

A secure setup produces an **admin client certificate** (`.pfx`/`.crt`) that you import into your browser to access Studio and that your applications use to authenticate. Security is covered in depth in chapter 9.

### Configuration: settings.json

Server configuration lives in `Server/settings.json`. Any setting can also be supplied via an environment variable prefixed with `RAVEN_` (dots become underscores).

```json
{
    "ServerUrl": "https://a.example.ravendb.community",
    "ServerUrl.Tcp": "tcp://a.example.ravendb.community:38888",
    "PublicServerUrl": "https://a.example.ravendb.community",
    "Setup.Mode": "LetsEncrypt",
    "License.Path": "license.json",
    "Security.Certificate.Path": "cluster.server.certificate.pfx",
    "DataDir": "RavenData",
    "Logs.Path": "Logs",
    "Logs.Mode": "Information"
}
```

Equivalent environment variables:

```bash
RAVEN_ServerUrl=https://a.example.ravendb.community
RAVEN_Security_Certificate_Path=cluster.server.certificate.pfx
RAVEN_DataDir=RavenData
```

### Creating Your First Database

In Studio, click **Databases > New database**, give it a name, choose the **replication factor** (number of nodes to host it on), optionally enable **encryption at rest**, and create. You can also create databases from the client:

```csharp
using Raven.Client.ServerWide;
using Raven.Client.ServerWide.Operations;

var record = new DatabaseRecord("Northwind");
store.Maintenance.Server.Send(new CreateDatabaseOperation(record, replicationFactor: 3));
```

Studio offers a **"Create sample data"** button inside any database to load the classic **Northwind** dataset for experimentation.

### Touring RavenDB Studio

**Studio** is served directly by the server at the root URL. Key sections:

| Section          | Purpose                                                                 |
|------------------|-------------------------------------------------------------------------|
| **Documents**    | Browse, edit, and create documents by collection.                       |
| **Indexes**      | View auto and static indexes, create/edit static indexes, see staleness.|
| **Query**        | Run **RQL** queries interactively with results and timings.             |
| **Tasks**        | Configure ETL, replication, subscriptions, backups (Ongoing Tasks).     |
| **Settings**     | Database/server settings, connection strings, client configuration.     |
| **Stats**        | Storage report, indexing performance, ongoing tasks status.             |
| **Cluster**      | Node topology, add/remove nodes, leader status.                         |
| **Manage Server**| Server-wide admin: certificates, cluster, logs, gather debug info.      |

The **Query** view is where you will spend a lot of early time — type RQL, hit run, and inspect results and the index used.

### Connecting from Code (Secure)

For a secured server, the client must present its certificate:

```csharp
using System.Security.Cryptography.X509Certificates;

var store = new DocumentStore
{
    Urls = new[] { "https://a.example.ravendb.community" },
    Database = "Northwind",
    Certificate = new X509Certificate2("admin.client.certificate.pfx", "optional-password")
}.Initialize();
```

### Health Check

Verify the server is up with a simple HTTP call to the build version endpoint:

```bash
curl http://localhost:8080/build/version
# {"BuildVersion":72000,"ProductVersion":"7.2", ...}
```

### Key Takeaways

- Run RavenDB via **Docker**, **native package**, **Cloud**, or **embedded**; expose ports **8080** (HTTP) and **38888** (TCP).
- The **Setup Wizard** secures a cluster with **Let's Encrypt** or your **own certificate**, producing client certificates for authentication.
- Configuration lives in **`settings.json`** and can be overridden by **`RAVEN_`** environment variables.
- **RavenDB Studio** is the built-in web GUI for documents, indexes, RQL queries, tasks, and cluster management.
- Load the **Northwind sample data** to start experimenting immediately.
