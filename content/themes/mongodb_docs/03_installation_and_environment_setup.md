# MongoDB
## Installation and Environment Setup

### Operating System Support and Installation

MongoDB is a cross-platform database supporting major enterprise operating systems, including Red Hat Enterprise Linux (RHEL), Ubuntu, Debian, macOS, and Windows Server. For production deployments, Linux is highly recommended due to its superior memory management, I/O schedulers, and process control capabilities.

#### Ubuntu Linux Installation Procedure

To install MongoDB Community Edition on Ubuntu, the official MongoDB repository must be configured to ensure access to verified, up-to-date binaries. The following sequence outlines the installation process:

```bash
# 1. Import the MongoDB public GPG key
curl -fsSL https://www.mongodb.org/static/pgp/server-8.0.asc |    sudo gpg --dearmor -o /usr/share/keyrings/mongodb-server-keyring.gpg

# 2. Create the list file for Ubuntu (e.g., Ubuntu 22.04 Jammy)
echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-keyring.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/8.0 multiverse" |    sudo tee /etc/apt/sources.list.d/mongodb-org-8.0.list

# 3. Reload local package database
sudo apt-get update

# 4. Install MongoDB packages (pinning versions is recommended for production)
sudo apt-get install -y mongodb-org
```

### Configuration Management via `mongod.conf`

The operational behavior of the `mongod` daemon is controlled via a YAML-formatted configuration file, typically located at `/etc/mongod.conf` on Linux systems. A production-ready configuration must define network bindings, storage paths, logging, and security parameters:

```yaml
storage:
  dbPath: /var/lib/mongodb
  journal:
    enabled: true
  wiredTiger:
    engineConfig:
      cacheSizeGB: 4.0

systemLog:
  destination: file
  logAppend: true
  path: /var/log/mongodb/mongod.log

net:
  port: 27017
  bindIp: 127.0.0.1,10.0.1.15 # Bind to localhost and private network interface
  tls:
    mode: requireTLS
    certificateKeyFile: /etc/ssl/mongodb.pem
    CAFile: /etc/ssl/ca.pem

security:
  authorization: enabled
  keyFile: /var/lib/mongodb/replica.key

replication:
  replSetName: prod-rs0
```

### Systemd Integration and Resource Limits

On modern Linux distributions, MongoDB is managed via `systemd`. To ensure the database has sufficient operating system resources to handle heavy concurrent workloads, system limits must be adjusted. The default system limits are often too restrictive, potentially leading to connection failures or thread starvation.

The MongoDB systemd service file (typically `/lib/systemd/system/mongod.service`) must be configured with appropriate `ulimit` settings:

```ini
[Service]
User=mongodb
Group=mongodb
EnvironmentFile=-/etc/default/mongod
ExecStart=/usr/bin/mongod --config /etc/mongod.conf
PIDFile=/var/run/mongodb/mongod.pid
# Recommended resource limits for MongoDB
LimitFSIZE=infinity
LimitCPU=infinity
LimitAS=infinity
LimitNOFILE=64000
LimitNPROC=64000
LimitMEMLOCK=infinity
TasksMax=infinity
```

After modifying the service file or configuration, the systemd daemon must be reloaded, and the service started and enabled:

```bash
sudo systemctl daemon-reload
sudo systemctl enable mongod
sudo systemctl start mongod
```

### Verification and Shell Connectivity

To verify the installation and establish a connection to the running instance, the modern MongoDB Shell (`mongosh`) is utilized. `mongosh` replaces the legacy `mongo` shell, providing an interactive JavaScript interface with syntax highlighting, autocompletion, and advanced debugging capabilities.

```bash
# Connect to the local instance with TLS and authentication
mongosh --host 10.0.1.15 --port 27017         --u "admin" --p "securePassword"         --authenticationDatabase "admin"         --tls --tlsCAFile /etc/ssl/ca.pem
```

Upon connection, executing `db.hostInfo()` and `db.serverStatus()` provides comprehensive diagnostics regarding the underlying operating system environment, CPU allocation, memory usage, and storage engine statistics, confirming a successful and healthy deployment.

### References

[1] [Install MongoDB Community Edition on Ubuntu](https://www.mongodb.com/docs/manual/tutorial/install-mongodb-on-ubuntu/) - Official step-by-step installation guide.
