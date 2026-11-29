---
title: "Docker Basics for Windows Admins: Images, Containers and Volumes"
description: "Docker for Windows admins: containers vs VMs, commands to run and inspect containers, volumes, ports, and building your first image from a Dockerfile."
category: cicd-devops
level: Intermediate
order: 4
read_time: 11
practice: docker
tags: [Docker, Containers, DevOps, Intermediate]
keywords: [docker for beginners, container vs virtual machine, docker run port volume, dockerfile example, docker compose basics]
---

Containers package an application with everything it needs to run – so it behaves the same on a laptop, a test server and production. Many tools you'll run as an admin (monitoring, CI agents, internal web apps) are now shipped as containers.

> **Lab:** Docker on an Ubuntu VM (`sudo apt install docker.io` or Docker's official repository), or Docker Desktop on Windows with WSL2. Examples use Linux containers.

## Container vs virtual machine

| | Virtual machine | Container |
|---|---|---|
| Includes | A whole OS with its own kernel | Just the app and its libraries; shares the host kernel |
| Start time | Minutes | Seconds |
| Size | GBs | MBs to a few hundred MB |
| Isolation | Strong (hypervisor) | Good, but weaker than a VM |
| Typical use | Servers, mixed workloads | Applications and services |

Linux containers need a Linux kernel; Windows containers run Windows apps on Windows Server. They aren't interchangeable.

{% include diagram.html name="container-vs-vm" %}

## Images and containers

- An **image** is a read-only template (like a VM template): `nginx:1.27`, `prom/prometheus`.
- A **container** is a running instance of an image. You can run many containers from one image.
- Images come from a **registry** – Docker Hub, or your company's private registry.

## Everyday commands

```bash
docker pull nginx:1.27                     # download an image
docker run -d --name web -p 8080:80 nginx:1.27   # run in background, map host 8080 → container 80
docker ps                                  # running containers
docker ps -a                               # including stopped
docker logs -f web                         # follow logs
docker exec -it web sh                     # open a shell inside
docker stop web && docker rm web           # stop and remove
docker images                              # local images
docker image prune                         # remove unused images
```

Open `http://<host>:8080` – nginx answers.

## Data: containers are disposable, volumes aren't

When you remove a container, anything written inside it is gone. Keep data in **volumes** or **bind mounts**:

```bash
docker volume create grafana-data
docker run -d --name grafana -p 3000:3000 -v grafana-data:/var/lib/grafana grafana/grafana
docker run -d --name web -p 8080:80 -v /srv/site:/usr/share/nginx/html:ro nginx:1.27
```

Now you can upgrade the container (remove and run a newer image) without losing data.

## Build your own image

`Dockerfile`:

```dockerfile
FROM nginx:1.27
COPY site/ /usr/share/nginx/html/
EXPOSE 80
```

```bash
docker build -t winops/demo-site:1.0 .
docker run -d -p 8081:80 winops/demo-site:1.0
```

Each instruction creates a **layer**; layers are cached, so rebuilds are fast.

## Docker Compose: several containers together

`compose.yaml`:

```yaml
services:
  prometheus:
    image: prom/prometheus
    ports: ["9090:9090"]
    volumes: ["./prometheus.yml:/etc/prometheus/prometheus.yml"]
  grafana:
    image: grafana/grafana
    ports: ["3000:3000"]
    volumes: ["grafana-data:/var/lib/grafana"]
volumes:
  grafana-data:
```

```bash
docker compose up -d
docker compose logs -f
docker compose down
```

This is how you'd run the [Prometheus and Grafana lab](/learn/prometheus-grafana-windows-exporter/) in one command.

## Good habits

- **Pin versions** (`nginx:1.27`, not `latest`) so updates are deliberate.
- Use official or trusted images; scan them for vulnerabilities in your pipeline.
- Don't put secrets in images – pass them at runtime.
- Run as a non-root user inside the container where possible.

## FAQ

**Will containers replace our Windows servers?**
Not wholesale. Many Windows apps still run best on VMs. Containers shine for new apps, tools and services that are built for them.

## What's next

Next: [Kubernetes concepts for infrastructure engineers](/learn/kubernetes-concepts-for-infrastructure-engineers/).
