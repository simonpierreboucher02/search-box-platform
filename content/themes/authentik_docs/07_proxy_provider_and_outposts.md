# Authentik
## 7. Proxy Provider and Outposts (Forward Auth)

Many applications have **no native SSO support** — they expose a web UI with weak or no authentication. The authentik **Proxy provider**, deployed via an **Outpost**, puts an authentication gate in front of any HTTP service. This chapter explains outposts, the proxy modes, and how to wire forward authentication into nginx, Traefik, and Kubernetes.

### What Is an Outpost

An **Outpost** is a separate, lightweight component (written in Go) that authentik **manages remotely**. It runs provider logic that can't live inside the core server: the **Proxy**, **LDAP**, and **RADIUS** providers. The outpost connects back to the authentik server over a WebSocket to receive configuration and validate sessions.

There are two deployment styles:

- **Embedded outpost** — ships inside the authentik server container; good for getting started and for simple proxy setups.
- **External outpost** — a standalone container/pod you deploy near your apps; required for production scale and for LDAP/RADIUS.

authentik can **manage** outposts automatically (Docker or Kubernetes integration) or you can deploy them **manually** with a token.

### The Proxy Provider

The **Proxy provider** authenticates HTTP requests. It operates in three modes:

| Mode | Description | Use when |
|------|-------------|----------|
| **Proxy** | The outpost fully reverse-proxies traffic to the upstream app | You want authentik to terminate and forward requests |
| **Forward auth (single application)** | Your existing reverse proxy asks the outpost per-request; one app per subdomain | You already run nginx/Traefik and want per-app policies |
| **Forward auth (domain level)** | One outpost protects a whole domain; no per-app config needed | You want to cover `*.example.com` with one gate |

**Forward auth** is the most popular pattern: your existing reverse proxy keeps doing the proxying and only consults the outpost to **check authentication and authorization**.

### How Forward Auth Works

```
   Browser ──► Reverse proxy ──(subrequest)──► Outpost /outpost.goauthentik.io/auth/...
                   │                                  │
                   │   200 + X-authentik-* headers ◄──┘  (allow, inject identity headers)
                   │   302 to authentik login ◄────────  (deny / not logged in)
                   ▼
                Upstream app  (receives identity headers)
```

For every request, the reverse proxy makes a **subrequest** to the outpost's auth endpoint. If the user has a valid session, the outpost returns **200** plus identity headers; otherwise it returns a redirect to the authentik login flow.

### Identity Headers

On success the outpost injects headers the upstream app can trust (when the app supports header-based auth or you map them):

| Header | Contents |
|--------|----------|
| `X-authentik-username` | Username |
| `X-authentik-email` | Email |
| `X-authentik-name` | Display name |
| `X-authentik-uid` | Stable user ID |
| `X-authentik-groups` | Pipe-separated group list |
| `X-authentik-entitlements` | Application entitlements |
| `X-authentik-jwt` | A signed JWT for the session |

### Creating a Proxy Provider

In the admin UI: **Applications → Providers → Create → Proxy Provider**. Key settings:

| Setting | Description |
|---------|-------------|
| **Authorization flow** | Flow run to authenticate users |
| **Mode** | Proxy / Forward auth (single) / Forward auth (domain) |
| **External host** | Public URL of the app (single mode) |
| **Internal host** | Upstream address the outpost forwards to (proxy mode) |
| **Authentication URL / Cookie domain** | For domain-level mode (e.g., `example.com`) |
| **Token validity / Skip path regex** | Session lifetime; unauthenticated paths |

After creating the provider and its application, **assign the provider to an outpost** under **Applications → Outposts**.

### Traefik Forward Auth Configuration

Define a **forwardAuth middleware** pointing at the outpost, then apply it to your routers.

```yaml
# docker-compose labels on the authentik outpost service or middleware definition
http:
  middlewares:
    authentik:
      forwardAuth:
        address: http://outpost.company:9000/outpost.goauthentik.io/auth/traefik
        trustForwardHeader: true
        authResponseHeaders:
          - X-authentik-username
          - X-authentik-groups
          - X-authentik-entitlements
          - X-authentik-email
          - X-authentik-name
          - X-authentik-uid
```

Apply it to a protected service:

```yaml
labels:
  - "traefik.http.routers.myapp.middlewares=authentik@docker"
```

Traefik also needs a router that sends `/outpost.goauthentik.io/` paths to the outpost so the login redirect works.

### nginx Forward Auth Configuration

Use `auth_request` to delegate to the outpost. Note that modern authentik requires an `X-Original-URL` (or `X-Original-URI`) header.

```nginx
location / {
    auth_request     /outpost.goauthentik.io/auth/nginx;
    error_page       401 = @goauthentik_proxy_signin;
    auth_request_set $auth_cookie $upstream_http_set_cookie;
    add_header       Set-Cookie $auth_cookie;

    # Pass identity headers to the upstream
    auth_request_set $authentik_username $upstream_http_x_authentik_username;
    auth_request_set $authentik_groups   $upstream_http_x_authentik_groups;
    proxy_set_header X-authentik-username $authentik_username;
    proxy_set_header X-authentik-groups   $authentik_groups;

    proxy_pass http://upstream-app:8080;
}

location /outpost.goauthentik.io {
    proxy_pass       http://authentik-outpost:9000/outpost.goauthentik.io;
    proxy_set_header X-Original-URL $scheme://$http_host$request_uri;
    add_header       Set-Cookie $auth_cookie;
    auth_request_set $auth_cookie $upstream_http_set_cookie;
}

location @goauthentik_proxy_signin {
    internal;
    add_header Set-Cookie $auth_cookie;
    return 302 /outpost.goauthentik.io/start?rd=$request_uri;
}
```

### Kubernetes Ingress (nginx-ingress)

For the nginx Ingress controller, annotate the protected Ingress to use the outpost as an external auth service:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: myapp
  annotations:
    nginx.ingress.kubernetes.io/auth-url: |-
      http://ak-outpost-authentik-embedded-outpost.authentik.svc.cluster.local:9000/outpost.goauthentik.io/auth/nginx
    nginx.ingress.kubernetes.io/auth-signin: |-
      https://myapp.example.com/outpost.goauthentik.io/start?rd=$escaped_request_uri
    nginx.ingress.kubernetes.io/auth-response-headers: |-
      Set-Cookie,X-authentik-username,X-authentik-groups,X-authentik-email
    nginx.ingress.kubernetes.io/auth-snippet: |-
      proxy_set_header X-Forwarded-Host $http_host;
spec:
  rules:
    - host: myapp.example.com
      http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: myapp
                port:
                  number: 80
```

### Deploying an External Outpost (Docker)

When using **manual** deployment, authentik gives you a token. Run the outpost container:

```bash
docker run -d --name authentik-proxy \
  -p 9000:9000 -p 9443:9443 \
  -e AUTHENTIK_HOST=https://auth.example.com \
  -e AUTHENTIK_INSECURE=false \
  -e AUTHENTIK_TOKEN=<outpost-token-from-ui> \
  ghcr.io/goauthentik/proxy:2026.5
```

The outpost registers itself, downloads its configuration, and appears as **healthy** in the Outposts list.

### Key Takeaways

- An **Outpost** is a managed Go component running the **Proxy / LDAP / RADIUS** providers; it can be **embedded** or **external**.
- The **Proxy provider** has three modes: **proxy**, **forward auth (single app)**, and **forward auth (domain level)**.
- **Forward auth** lets your existing nginx/Traefik proxy delegate per-request auth checks to the outpost.
- On success the outpost injects **`X-authentik-*` identity headers** the upstream app can consume.
- For Kubernetes, use **nginx-ingress annotations** (`auth-url`, `auth-signin`, `auth-response-headers`) pointing at the outpost service.
