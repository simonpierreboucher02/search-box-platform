# Greenplum
## 3. Installation and Cluster Setup

This chapter walks through preparing hosts, configuring the operating system, installing the Greenplum software, and initializing a multi-node cluster with `gpinitsystem`. Examples target **VMware Greenplum 7** on Linux (RHEL/Rocky 8/9); the same workflow applies to **Apache Cloudberry** with renamed packages. All commands assume the dedicated OS user **`gpadmin`**.

### Planning the Cluster

A Greenplum cluster consists of:

| Role | Count | Notes |
|------|-------|-------|
| **Coordinator host** | 1 | Client entry point, global catalog |
| **Standby coordinator host** | 1 (recommended) | Hot standby of the coordinator |
| **Segment hosts** | N | Run primary + mirror segment instances |

Plan **primaries per host** based on cores and memory (a common rule: number of primaries ≈ cores per host that you want active in parallel, leaving headroom for mirrors). Place mirrors on **different hosts** than their primaries.

### OS Prerequisites

Greenplum is sensitive to kernel and resource limits. Apply these on **every host** identically.

```bash
# /etc/sysctl.d/10-gpdb.conf  (illustrative recommended values)
kernel.shmmax = 810810728448
kernel.shmall = 197951824
vm.overcommit_memory = 2
vm.overcommit_ratio = 95
net.core.rmem_max = 2097152
net.core.wmem_max = 2097152
net.ipv4.ip_local_port_range = 10000 65535
vm.swappiness = 10

# /etc/security/limits.d/20-nproc.conf
gpadmin soft nofile 524288
gpadmin hard nofile 524288
gpadmin soft nproc  131072
gpadmin hard nproc  131072
```

```bash
# Apply sysctl and disable Transparent Huge Pages + tuning
sudo sysctl -p /etc/sysctl.d/10-gpdb.conf
sudo systemctl disable --now firewalld     # or open required ports
# Set XFS mount options for data volumes (recommended)
# /dev/sdb1 /data1 xfs rw,nodev,noatime,nobarrier,inode64 0 0
```

Recommended file system is **XFS**. Set the I/O scheduler and read-ahead per device:

```bash
sudo /sbin/blockdev --setra 16384 /dev/sdb     # 16 MB read-ahead
echo deadline | sudo tee /sys/block/sdb/queue/scheduler
```

### Create the gpadmin User and SSH Trust

Greenplum utilities orchestrate all hosts over **passwordless SSH** as `gpadmin`.

```bash
# On every host
sudo useradd gpadmin
echo 'gpadmin:changeme' | sudo chpasswd

# After installing the binaries, exchange SSH keys cluster-wide
su - gpadmin
# hostfile_exkeys lists EVERY host (coordinator, standby, all segments)
gpssh-exkeys -f hostfile_exkeys
```

### Install the Software

```bash
# RPM install (VMware Greenplum 7); installs to /usr/local/greenplum-db-7.x.x
sudo dnf install ./greenplum-db-7.x.x-el9-x86_64.rpm

# Source the environment (do this in gpadmin's .bashrc)
source /usr/local/greenplum-db/greenplum_path.sh

# Push the install to all hosts (or install RPM on each host)
gpssh -f hostfile_all 'sudo dnf install -y /tmp/greenplum-db-7.x.x-el9-x86_64.rpm'
```

```bash
# gpadmin ~/.bashrc essentials
source /usr/local/greenplum-db/greenplum_path.sh
export COORDINATOR_DATA_DIRECTORY=/data/coordinator/gpseg-1
export PGPORT=5432
export PGDATABASE=postgres
```

### Prepare Data Directories

```bash
# Coordinator host
sudo mkdir -p /data/coordinator && sudo chown gpadmin /data/coordinator

# Each segment host: one dir per primary and per mirror
gpssh -f hostfile_segs 'sudo mkdir -p /data/primary /data/mirror; \
  sudo chown gpadmin /data/primary /data/mirror'
```

### Validate Hardware (gpcheckperf)

Before initializing, validate disk and network throughput across hosts.

```bash
# Disk I/O and memory bandwidth test
gpcheckperf -f hostfile_segs -r ds -D -d /data/primary

# Network performance test (parallel pairs)
gpcheckperf -f hostfile_segs -r N -d /tmp
```

### The gpinitsystem Configuration File

Cluster initialization is driven by a config file plus a segment **hostfile**.

```bash
# gpinitsystem_config
ARRAY_NAME="GP Production Cluster"
SEG_PREFIX=gpseg
PORT_BASE=6000
# One entry per primary data directory per host (4 primaries/host here)
declare -a DATA_DIRECTORY=(/data/primary /data/primary /data/primary /data/primary)

COORDINATOR_HOSTNAME=gp-coordinator
COORDINATOR_DIRECTORY=/data/coordinator
COORDINATOR_PORT=5432
TRUSTED_SHELL=ssh
ENCODING=UNICODE

# Mirroring
MIRROR_PORT_BASE=7000
declare -a MIRROR_DATA_DIRECTORY=(/data/mirror /data/mirror /data/mirror /data/mirror)
```

```bash
# hostfile_segs  — segment hostnames, one per line
sdw1
sdw2
sdw3
sdw4
```

### Initialize the Cluster

```bash
# Initialize with mirrors using "group" mirroring placement,
# and configure a standby coordinator on smdw in one step.
gpinitsystem -c gpinitsystem_config \
             -h hostfile_segs \
             --mirror-mode=group \
             -s smdw -P 5433
```

`gpinitsystem` creates the coordinator, all primary and mirror segments, and the template database. On success it prints the value to set as `COORDINATOR_DATA_DIRECTORY`.

### Start, Stop, and Verify

```bash
gpstart -a            # start the whole cluster (non-interactive)
gpstop  -a            # stop gracefully
gpstop -r -a          # restart
gpstop -u             # reload pg_hba.conf / config without downtime

gpstate               # overall cluster status summary
gpstate -e            # show segments in non-preferred role / failed mirrors
gpstate -m            # mirror status detail
```

```sql
-- Confirm topology and that all segments are up
SELECT content, role, preferred_role, status
FROM gp_segment_configuration ORDER BY content, role;
```

### Client Access Configuration

Edit `pg_hba.conf` in the coordinator data directory to allow client subnets, then reload.

```text
# COORDINATOR_DATA_DIRECTORY/pg_hba.conf
host    all    all    10.0.0.0/24    md5
host    analytics    bi_user    10.0.5.0/24    scram-sha-256
```

```bash
gpstop -u             # reload without restarting the cluster
```

### Expanding the Cluster Later

Add new segment hosts and redistribute data online with `gpexpand`.

```bash
gpexpand -f new_hosts_file          # interactive: define new segments
gpexpand                            # phase 2: redistribute existing tables
```

### Key Takeaways

- A cluster = **coordinator** + recommended **standby coordinator** + multiple **segment hosts** running primaries and mirrors.
- OS prep is mandatory: **sysctl** kernel params, **ulimits**, **XFS** with `noatime`, disabled THP, and passwordless **SSH** for `gpadmin`.
- Validate hardware with **`gpcheckperf`** before initializing.
- **`gpinitsystem`** builds the cluster from a config file + hostfile; enable mirrors and a standby coordinator at init time.
- Operate the cluster with **`gpstart` / `gpstop` / `gpstate`**, manage client access via `pg_hba.conf` + `gpstop -u`, and grow online with **`gpexpand`**.
