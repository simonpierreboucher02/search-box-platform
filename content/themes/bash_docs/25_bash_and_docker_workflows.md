# Bash
## Bash and Docker Workflows

Bash (Bourne Again SHell) is a powerful command-line interpreter widely used across Unix-like operating systems. Its versatility makes it an indispensable tool for automating tasks, managing systems, and orchestrating workflows, especially in modern DevOps environments where containerization technologies like Docker are prevalent. This chapter explores the synergistic relationship between Bash scripting and Docker, demonstrating how to leverage Bash to streamline Docker operations, manage containers, build images, and integrate Docker into continuous integration/continuous deployment (CI/CD) pipelines.

### Introduction to Docker and Bash Integration

Docker has revolutionized software development and deployment by providing a platform for developing, shipping, and running applications in isolated environments called containers. These containers encapsulate an application and its dependencies, ensuring consistency across different environments. Bash scripting plays a crucial role in automating the lifecycle of these containers, from image building and running to monitoring and cleanup. The ability of Bash to execute commands, handle variables, control flow, and interact with the file system makes it an ideal companion for Docker's command-line interface (CLI).

**Why integrate Bash with Docker?**

*   **Automation**: Automate repetitive Docker tasks, such as building images, running containers, and cleaning up resources.
*   **Orchestration**: Script complex multi-container applications, defining their startup order, networking, and volume mounts.
*   **CI/CD Integration**: Embed Docker commands within CI/CD pipelines to automate testing, building, and deployment processes.
*   **Custom Tooling**: Develop custom scripts and utilities that extend Docker's functionality or tailor it to specific project needs.
*   **Error Handling**: Implement robust error checking and recovery mechanisms for Docker operations.

### Core Docker Commands in Bash Scripts

Interacting with Docker from Bash primarily involves executing `docker` CLI commands. Understanding how to capture output, handle exit codes, and pass variables is fundamental.

#### Executing Basic Docker Commands

Basic Docker commands like `docker run`, `docker build`, `docker ps`, and `docker stop` can be directly embedded in Bash scripts. It is crucial to check the exit status of these commands to ensure successful execution.

```bash
#!/bin/bash

# Exit immediately if a command exits with a non-zero status.
set -e

IMAGE_NAME="my-app-image"
CONTAINER_NAME="my-app-container"

# Build a Docker image
echo "Building Docker image: ${IMAGE_NAME}"
docker build -t "${IMAGE_NAME}" .

# Check if the build was successful
if [ $? -eq 0 ]; then
    echo "Docker image built successfully."
else
    echo "Error: Docker image build failed." >&2
    exit 1
fi

# Run a Docker container
echo "Running Docker container: ${CONTAINER_NAME}"
docker run -d --name "${CONTAINER_NAME}" -p 8080:80 "${IMAGE_NAME}"

# Check if the container started successfully
if [ $? -eq 0 ]; then
    echo "Docker container started successfully."
else
    echo "Error: Docker container failed to start." >&2
    exit 1
fi

# List running containers
echo "Running containers:"
docker ps | grep "${CONTAINER_NAME}"

# Stop and remove the container after some operations (example cleanup)
# docker stop "${CONTAINER_NAME}"
# docker rm "${CONTAINER_NAME}"

echo "Script finished."
```

In this example, `set -e` ensures that the script will exit immediately if any command fails. This is a common best practice in Bash scripting for robustness [1]. The `$?` variable holds the exit status of the last executed command, allowing for explicit error handling.

#### Capturing Docker Command Output

Often, Bash scripts need to capture the output of Docker commands for further processing. This can be achieved using command substitution (`$()` or backticks `` ` ``).

```bash
#!/bin/bash

set -e

IMAGE_ID=$(docker images -q my-app-image:latest)

if [ -z "${IMAGE_ID}" ]; then
    echo "Image my-app-image:latest not found."
    # Handle case where image doesn't exist, e.g., build it
else
    echo "Image ID for my-app-image:latest is: ${IMAGE_ID}"
fi

CONTAINER_IP=$(docker inspect -f '{{ .NetworkSettings.IPAddress }}' my-app-container)

if [ -z "${CONTAINER_IP}" ]; then
    echo "Container my-app-container not running or does not exist."
else
    echo "IP Address of my-app-container: ${CONTAINER_IP}"
fi
```

This script demonstrates how to retrieve an image ID and a container's IP address, which are common requirements for dynamic scripting. The `-z` operator checks if a string is empty, useful for validating if a command returned any output [2].

### Advanced Bash Scripting for Docker Management

Bash provides powerful constructs for looping, conditional logic, and function definition, which are invaluable for managing complex Docker environments.

#### Looping Through Containers or Images

Iterating over a list of containers or images is a frequent requirement. Bash `for` loops combined with `docker ps` or `docker images` can achieve this.

```bash
#!/bin/bash

set -e

# Stop and remove all containers with a specific name pattern
for CONTAINER_ID in $(docker ps -aq --filter "name=dev-*" ); do
    echo "Stopping and removing container: ${CONTAINER_ID}"
    docker stop "${CONTAINER_ID}"
    docker rm "${CONTAINER_ID}"
done

# Remove all dangling images (images not associated with any container)
echo "Removing dangling Docker images..."
DANGLING_IMAGES=$(docker images -f "dangling=true" -q)
if [ -n "${DANGLING_IMAGES}" ]; then
    docker rmi "${DANGLING_IMAGES}"
    echo "Dangling images removed."
else
    echo "No dangling images found."
fi
```

This script showcases how to use `docker ps -aq --filter "name=dev-*"` to get IDs of containers matching a pattern and `docker images -f "dangling=true" -q` to find dangling images. The `-n` operator checks if a string is not empty [2].

#### Conditional Logic for Docker State

Bash `if/else` statements are essential for making decisions based on the state of Docker resources.

```bash
#!/bin/bash

set -e

CONTAINER_NAME="my-web-app"
IMAGE_NAME="my-web-app-image"

# Check if container is running
if docker ps --filter "name=${CONTAINER_NAME}" --format "{{.Names}}" | grep -q "${CONTAINER_NAME}"; then
    echo "Container ${CONTAINER_NAME} is running."
else
    echo "Container ${CONTAINER_NAME} is not running. Attempting to start..."
    if docker ps -a --filter "name=${CONTAINER_NAME}" --format "{{.Names}}" | grep -q "${CONTAINER_NAME}"; then
        echo "Container ${CONTAINER_NAME} exists but is stopped. Starting it."
        docker start "${CONTAINER_NAME}"
    else
        echo "Container ${CONTAINER_NAME} does not exist. Creating and starting it."
        docker run -d --name "${CONTAINER_NAME}" "${IMAGE_NAME}"
    fi
fi
```

This script demonstrates checking if a container is running, stopped, or doesn't exist, and then taking appropriate action. The `grep -q` command is used to suppress output and only return an exit status, which is ideal for conditional checks [3].

### Bash Functions for Reusable Docker Operations

Encapsulating common Docker operations within Bash functions promotes code reusability and modularity, making scripts cleaner and easier to maintain.

```bash
#!/bin/bash

set -e

# Function to check if a Docker image exists locally
image_exists() {
    local img_name="$1"
    docker images -q "${img_name}" | grep -q .
}

# Function to check if a Docker container is running
container_running() {
    local c_name="$1"
    docker ps --filter "name=${c_name}" --format "{{.Names}}" | grep -q "${c_name}"
}

# Function to stop and remove a container
stop_and_remove_container() {
    local c_name="$1"
    if container_running "${c_name}"; then
        echo "Stopping container ${c_name}..."
        docker stop "${c_name}"
    fi
    if docker ps -a --filter "name=${c_name}" --format "{{.Names}}" | grep -q "${c_name}"; then
        echo "Removing container ${c_name}..."
        docker rm "${c_name}"
    fi
}

IMAGE="my-service-image"
CONTAINER="my-service-container"

# Main workflow
if ! image_exists "${IMAGE}"; then
    echo "Image ${IMAGE} not found. Building..."
    docker build -t "${IMAGE}" .
fi

stop_and_remove_container "${CONTAINER}"

echo "Starting new container ${CONTAINER}..."
docker run -d --name "${CONTAINER}" -p 80:80 "${IMAGE}"

echo "Service deployed."
```

Functions like `image_exists` and `container_running` provide clear abstractions for common checks, improving script readability. The `local` keyword ensures that variables declared within a function are scoped to that function, preventing unintended side effects [2].

### Docker Compose with Bash

Docker Compose is a tool for defining and running multi-container Docker applications. Bash scripts can interact with `docker-compose` to manage the entire application stack.

```bash
#!/bin/bash

set -e

COMPOSE_FILE="docker-compose.yml"

# Ensure docker-compose file exists
if [ ! -f "${COMPOSE_FILE}" ]; then
    echo "Error: ${COMPOSE_FILE} not found!" >&2
    exit 1
fi

# Bring up the services defined in docker-compose.yml
echo "Bringing up Docker Compose services..."
docker-compose -f "${COMPOSE_FILE}" up -d --build

# Check if services started successfully
if [ $? -eq 0 ]; then
    echo "Docker Compose services started successfully."
else
    echo "Error: Docker Compose services failed to start." >&2
    exit 1
fi

# List services
echo "Running Docker Compose services:"
docker-compose -f "${COMPOSE_FILE}" ps

# To stop and remove services:
# echo "Stopping and removing Docker Compose services..."
# docker-compose -f "${COMPOSE_FILE}" down

echo "Docker Compose workflow finished."
```

This script demonstrates how to use `docker-compose up -d --build` to start and build services in detached mode. The `-f` flag specifies the Compose file [4].

### Edge Cases and Best Practices

When integrating Bash with Docker, several considerations are crucial for building robust and maintainable scripts.

#### Error Handling and Exit Codes

Always check the exit codes of Docker commands. A non-zero exit code indicates an error. Using `set -e` is a good starting point, but for specific error handling, explicit `if [ $? -ne 0 ]` checks are necessary.

#### Resource Cleanup

Containers and images can consume significant disk space. Scripts should include cleanup routines to remove unused resources, especially in CI/CD environments.

```bash
#!/bin/bash

# Function to clean up Docker resources
cleanup_docker() {
    echo "Cleaning up Docker resources..."
    # Stop all running containers
    docker stop $(docker ps -aq)
    # Remove all containers
    docker rm $(docker ps -aq)
    # Remove all images
    docker rmi $(docker images -q)
    # Remove all volumes
    docker volume rm $(docker volume ls -q)
    # Remove all networks
    docker network rm $(docker network ls -q)
    echo "Docker cleanup complete."
}

# Call cleanup_docker at the end of the script or on error
# trap cleanup_docker EXIT # This will run cleanup_docker when the script exits

# Example usage:
# cleanup_docker
```

**Warning**: The `cleanup_docker` function above is highly destructive and should be used with extreme caution, preferably only in isolated development or testing environments. It stops and removes *all* containers, images, volumes, and networks. In production or shared environments, always target specific resources for removal.

#### Security Considerations

*   **Rootless Docker**: Where possible, use rootless Docker to reduce the attack surface [5].
*   **Least Privilege**: Ensure that the user executing Docker commands has only the necessary permissions.
*   **Image Trust**: Verify the authenticity of Docker images, especially those from public registries.
*   **Sensitive Data**: Avoid hardcoding sensitive information (e.g., API keys, passwords) directly in scripts or Dockerfiles. Use Docker secrets or environment variables securely.

#### Performance Optimization

*   **Layer Caching**: Optimize Dockerfile instructions to leverage layer caching during image builds.
*   **Multi-stage Builds**: Use multi-stage builds to create smaller, more efficient images.
*   **Resource Limits**: Set appropriate resource limits for containers to prevent resource exhaustion on the host.

### POSIX vs. Bash-Specific Behaviors

While Bash is largely POSIX compliant, it offers extensions that can simplify Docker workflows. When writing scripts for portability across different shells, stick to POSIX standards. However, for scripts specifically targeting Bash environments, leveraging Bash-specific features can enhance functionality.

| Feature             | POSIX Shell (e.g., `sh`) | Bash Specific (`bash`)                                   | Relevance to Docker Workflows                                   |
| :------------------ | :----------------------- | :------------------------------------------------------- | :-------------------------------------------------------------- |
| **Command Substitution** | `` `command` ``          | `$(command)`                                             | Both are fine; `$(command)` is generally preferred for nesting and readability. |
| **Array Variables** | Not directly supported   | Indexed and associative arrays                           | Useful for managing lists of container names, image tags, or configuration parameters. |
| **Process Substitution** | Not supported            | `<(list)` and `>(list)`                                  | Less common in direct Docker CLI usage, but useful for complex data piping with Docker commands. |
| **Conditional Expressions** | `[ expr ]`               | `[[ expr ]]` (more powerful, e.g., regex matching)       | `[[ ... ]]` offers more robust string and pattern matching for Docker output parsing. |
| **Local Variables** | Not directly supported   | `local varname`                                          | Essential for writing clean, modular Bash functions for Docker operations. |

### Real-World DevOps Administration Contexts

Bash and Docker workflows are central to many DevOps practices.

#### CI/CD Pipelines

Bash scripts are often the glue that holds CI/CD pipelines together, orchestrating Docker builds, tests, and deployments. For example, a Jenkins pipeline might execute a Bash script to build a Docker image, push it to a registry, and then deploy it to a Kubernetes cluster.

#### Local Development Environments

Developers use Bash scripts to quickly spin up and tear down local development environments based on Docker Compose, ensuring consistency with production.

#### System Monitoring and Health Checks

Bash scripts can periodically check the health of Docker containers, restart failed services, or send alerts based on container logs or status.

```bash
#!/bin/bash

set -e

CONTAINER_NAME="my-prod-app"
HEALTH_CHECK_URL="http://localhost:8080/health"

# Function to check container health
check_container_health() {
    if ! docker ps --filter "name=${CONTAINER_NAME}" --format "{{.Status}}" | grep -q "Up"; then
        echo "Container ${CONTAINER_NAME} is not running. Attempting to restart..."
        docker start "${CONTAINER_NAME}"
        sleep 5 # Give it some time to start
        if ! docker ps --filter "name=${CONTAINER_NAME}" --format "{{.Status}}" | grep -q "Up"; then
            echo "Error: Failed to restart container ${CONTAINER_NAME}." >&2
            return 1
        fi
    fi

    # Perform HTTP health check
    if ! curl --fail --silent "${HEALTH_CHECK_URL}" > /dev/null; then
        echo "Health check for ${CONTAINER_NAME} failed. Restarting..."
        docker restart "${CONTAINER_NAME}"
        sleep 10 # Give it more time to become healthy
        if ! curl --fail --silent "${HEALTH_CHECK_URL}" > /dev/null; then
            echo "Critical Error: ${CONTAINER_NAME} health check continuously failing." >&2
            return 1
        fi
    fi
    echo "Container ${CONTAINER_NAME} is healthy."
    return 0
}

# Main loop for continuous monitoring (example)
while true; do
    check_container_health
    if [ $? -ne 0 ]; then
        echo "Sending alert for ${CONTAINER_NAME}..."
        # Add alert mechanism here (e.g., email, Slack notification)
    fi
    sleep 60 # Check every minute
done
```

This script demonstrates a basic health check and restart mechanism for a Docker container, crucial for maintaining service availability. It uses `curl --fail --silent` to perform a non-verbose HTTP request and fail on error [6].

### Comparison of Docker CLI Options for Common Tasks

Understanding the various options available for Docker commands is key to writing efficient and precise Bash scripts.

| Task                | `docker run` Options                               | `docker build` Options                               | `docker ps` Options                                    |
| :------------------ | :------------------------------------------------- | :--------------------------------------------------- | :----------------------------------------------------- |
| **Detached Mode**   | `-d` (run in background)                           | N/A                                                  | N/A                                                    |
| **Port Mapping**    | `-p host_port:container_port`                      | N/A                                                  | N/A                                                    |
| **Volume Mounting** | `-v host_path:container_path`                      | N/A                                                  | N/A                                                    |
| **Environment Vars**| `-e KEY=VALUE`                                     | `--build-arg KEY=VALUE` (for build-time variables)   | N/A                                                    |
| **Container Naming**| `--name container_name`                            | N/A                                                  | `--filter "name=..."`                                  |
| **Image Tagging**   | N/A                                                | `-t image_name:tag`                                  | N/A                                                    |
| **Show All**        | N/A                                                | N/A                                                  | `-a` (show all containers, including stopped)          |
| **Quiet Output**    | N/A                                                | `-q` (suppress build output, show only image ID)     | `-q` (show only container IDs)                         |

### Conclusion

Bash scripting is an indispensable skill for anyone working with Docker. It provides the flexibility and power to automate complex container workflows, integrate Docker into CI/CD pipelines, and build custom management tools. By adhering to best practices in error handling, resource management, and security, and by understanding the nuances of Bash features, developers and system administrators can create robust, efficient, and maintainable Docker-centric solutions.

### References

[1] GNU Bash Reference Manual. "Shell Builtin Commands". Available at: [https://www.gnu.org/software/bash/manual/bash.html#Shell-Builtin-Commands](https://www.gnu.org/software/bash/manual/bash.html#Shell-Builtin-Commands)
[2] GNU Bash Reference Manual. "Conditional Constructs". Available at: [https://www.gnu.org/software/bash/manual/bash.html#Conditional-Constructs](https://www.gnu.org/software/bash/manual/bash.html#Conditional-Constructs)
[3] `grep` man page. Available at: [https://man7.org/linux/man-pages/man1/grep.1.html](https://man7.org/linux/man-pages/man1/grep.1.html)
[4] Docker Compose documentation. "Overview of Docker Compose". Available at: [https://docs.docker.com/compose/](https://docs.docker.com/compose/)
[5] Docker documentation. "Run the Docker daemon as a non-root user (Rootless mode)". Available at: [https://docs.docker.com/engine/security/rootless/](https://docs.docker.com/engine/security/rootless/)
[6] `curl` man page. Available at: [https://man7.org/linux/man-pages/man1/curl.1.html](https://man7.org/linux/man-pages/man1/curl.1.html)
