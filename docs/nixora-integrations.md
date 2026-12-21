# Nixora Integrations: CLI and MCP

Use the Nixora command-line interface (CLI) to manage your account, workloads, deployments, and source uploads from a terminal. Connect the Nixora Model Context Protocol (MCP) server to a compatible AI client to inspect deployment information and, when authorized, request preflights or deployments.

Both integrations use the Nixora API Gateway. Your organization membership and role permissions are checked by the gateway for each request.

## Choose an integration

| Integration | Best for | Access pattern |
|---|---|---|
| Nixora CLI | Direct terminal use, scripts, and CI workflows | Sign in with your Nixora account; credentials are stored in the operating system credential manager. |
| Nixora MCP | Letting a compatible AI client inspect deployments or guide authorized workflows | Connect to Nixora's hosted MCP endpoint and sign in through the browser-based OAuth flow. |

## Nixora CLI

### Install

Download the latest archive for your operating system and processor from [Nixora CLI GitHub Releases](https://github.com/nixora-hq/nixora-cli/releases). Use `amd64`/`x86_64` for most computers and `arm64` for ARM devices. Releases provide a ZIP archive for Windows and TAR.GZ archives for macOS and Linux.

Download `checksums.txt` from the same release and verify the archive's SHA-256 checksum before extracting it. Put the `nixora` executable (or `nixora.exe`) in a directory on your `PATH`, then open a new terminal and check the installation:

```sh
nixora version
nixora --help
```

If no release is available for your platform, install [Go 1.23 or later](https://go.dev/dl/), clone the [CLI repository](https://github.com/nixora-hq/nixora-cli), and build it:

```sh
go build -o nixora .
```

Development builds use `http://localhost:8000` by default. Published binaries are built with the release workflow's configured gateway URL.

### Sign up and sign in

Create an account, verify the address using the token from your verification email, then sign in:

```sh
nixora signup
nixora verify-email
nixora login
nixora whoami
```

The CLI prompts for required values. You can pass `--email` and other supported fields to `signup`; `verify-email` accepts the token at a secure prompt or through `NIXORA_VERIFICATION_TOKEN`. Do not put tokens directly in command arguments. Signup can create an organization or use an invitation token. Review and accept the terms when prompted.

The CLI stores session and device credentials in the operating system credential manager. If secure storage is not available, login fails instead of saving credentials as plain text. Use `nixora logout` to end the session and clear local credentials.

### Initialize a project

From your application directory, create or resolve a Nixora workload and write its non-secret project settings to `nixora.yaml`:

```sh
nixora init --name my-service --type backend_api --environment development --provider aws --runtime-target ecs
```

You can also run `nixora init` on its own. The CLI interactively prompts for the workload name, type, environment, and runtime target, then creates or resolves the workload and writes `nixora.yaml`:

```sh
nixora init
```

The workload type, environment, provider, and runtime target must match the options supported by your Nixora account and deployment setup. The provider defaults to `cloudflare` unless you pass `--provider`. It detects the project root from `nixora.yaml`, a Git root, or common project files; use `--project-root <path>` to select a directory explicitly.

### Deploy

Preview the files that will be packaged, then start a deployment:

```sh
nixora deploy --dry-run
nixora deploy
```

The CLI packages the project, uploads and verifies the source bundle, requests a deployment, and shows deployment events. Packaging honors the project's ignore rules and reports exclusions and warnings. Use `nixora deploy --exclude path1,path2` to add comma-separated exclusions, or `--project-root <path>` to choose a different source directory.

For a Cloudflare `frontend_app`, a preflight is required. The first deploy attempt uploads and verifies the source bundle, then reports its ID. Request a preflight and retry with the returned ID:

```sh
nixora preflight <source-bundle-id>
nixora deploy --preflight-id <preflight-id>
```

### CLI command reference

Run `nixora <command> --help` or `nixora --help` to see accepted options. Common commands include:

| Command | Purpose |
|---|---|
| `signup`, `verify-email`, `resend-verification` | Create an account and verify its email address. |
| `login`, `logout`, `whoami` | Manage the local CLI session and inspect the signed-in account. |
| `org list` | List organizations visible to the account. The active organization is fixed by the login session; organization switching is not currently available. |
| `init` | Resolve/create a workload and write project configuration. |
| `workload list`, `workload show [id]` | List workloads or inspect one workload. `show` uses the configured project workload when no ID is supplied. |
| `workload configure [id]` | Update workload settings. See `nixora workload configure --help` for fields. |
| `workload archive --workload-id <id> --confirm [--reason text]` | Archive the explicitly named workload. |
| `workload unarchive --workload-id <id> [--reason text]` | Restore the explicitly named workload. |
| `workload delete --workload-id <id> --confirm` | Permanently delete the explicitly named workload. |
| `deploy [--dry-run] [--preflight-id id]` | Preview or upload source and create a deployment. |
| `preflight <source-bundle-id>` | Request or inspect preflight checks for an uploaded source bundle. |
| `deployment list`, `deployment show <id>`, `deployment step <id> <step>` | Browse deployments, inspect a deployment, or inspect a workflow step. |
| `status [deployment-id] [--watch]` | Show a deployment status, or watch the configured workload's latest deployment. |
| `logs <deployment-id> [--step builder] [--follow]` | Read deployment logs. The builder step option shows build output only. |
| `explain <deployment-id> [--for-ai]` | Get a deployment failure explanation. |
| `rollback <deployment-id>` | Request a rollback for a deployment. |
| `approval list`, `approval decide` | Review and decide eligible deployment approvals. |
| `source status <source-bundle-id>` | Check source bundle verification status. |
| `doctor`, `version`, `completion` | Diagnose CLI setup, print version, or generate shell completion. |

Archive and delete require `--workload-id` (or a positional workload ID) and never default to the workload in `nixora.yaml`; archive and delete also require `--confirm`. Check the target ID before confirming.

### Global options and configuration

Global flags can appear before or after the command:

```sh
nixora --output json deployment list
```

| Option | Purpose |
|---|---|
| `--org <organization-id>` | Select the organization expected by the current login session; it cannot switch the session's organization. |
| `--config <path>` | Use a specific CLI configuration file. |
| `--output table\|json\|yaml` | Choose human-readable, JSON, or YAML output. |
| `--no-input` | Fail instead of prompting; useful in scripts and CI. |
| `--no-color` | Disable terminal colors. |

Project `nixora.yaml` stores workload identifiers and settings, not secrets. User configuration is stored in the platform's standard configuration directory. `NIXORA_API_URL`, `NIXORA_ORG`, `NIXORA_ACCESS_TOKEN`, and `NIXORA_REFRESH_TOKEN` can be supplied by an external secret manager or deployment environment. Avoid exposing credentials in shell history, logs, or process listings.

Human output is intended for interactive terminals. JSON/YAML output is suitable for scripts. `NO_COLOR` disables colors; `FORCE_COLOR=1` or `CLICOLOR_FORCE=1` forces them for piped output. `NIXORA_THEME=light|dark` selects the palette and `NIXORA_ASCII=1` uses ASCII status symbols.

## Nixora MCP Server

### What MCP provides

MCP makes Nixora deployment information and selected actions available to compatible AI clients as structured tools. The client can inspect deployment data and, if the signed-in user is authorized, request preflights or create deployments. The AI client still needs your authorization to edit your repository or initiate a deployment according to your client settings.

### Connect a client

The hosted Nixora MCP server uses Streamable HTTP and OAuth. Add this server URL in your MCP-compatible client:

```text
https://mcp.nixora.co.in/mcp
```

Choose the client's remote/HTTP MCP connection option. Complete the browser sign-in and organization authorization flow when prompted. The client discovers OAuth settings from the server's protected-resource metadata. Exact setup screens differ between clients; refer to your client's MCP documentation if it asks for a server URL, transport, or authentication method. Do not paste an access token into a configuration file.

### Available MCP tools

| Tool | Inputs | Use |
|---|---|---|
| `ping` | None | Confirm connectivity and read the server version. |
| `list_deployments` | Optional `workload_id`, `limit` (1–100), `cursor` | List recent deployments in the active organization. Use the returned cursor for another page. |
| `get_deployment_status` | `deployment_id` | Read deployment status and lifecycle information. |
| `get_deployment_logs` | `deployment_id`; optional pagination inputs | Read gateway-redacted deployment logs. |
| `get_failure_context` | `deployment_id`; optional `log_limit` (maximum 30), `step_name` | Read failed-step details, stable error code, available saved advice, and bounded redacted logs. Supported steps include `health_verifier`, `cloudflare_deployer`, `release_diff`, `client_bundle_secret_scan`, `builder`, `planner`, and `analyzer`. |
| `get_diagnostic_report` | `deployment_id` | Read a legacy best-effort diagnosis. Prefer `get_failure_context` for failure investigation. |
| `request_preflight` | `workload_id` and exactly one of `source_bundle_id` or `github_source_reference_id`; optional `options`, `force_refresh` | Queue or reuse a source-pinned preflight. |
| `get_preflight_report` | `preflight_id`; optional one source reference | Read the report and optionally check that it matches the supplied source. |
| `create_deployment` | `workload_id`, exactly one immutable source reference, required `idempotency_key`, optional preflight/options | Create a deployment request. Production remains subject to human approval. |

The server also provides two prompts for compatible clients:

- `diagnose_failed_deployment`: gather status and failure context and propose next steps without editing, retrying, deploying, or approving.
- `fix_and_redeploy`: guide an authorized coding agent through a fix, fresh preflight, and deployment request. `guided` mode asks before applying changes and creating a deployment. `autonomous` mode is intended only when you explicitly selected that mode and authorized the task. Production approval remains a separate human decision.

### Security and permissions

The hosted server authenticates clients with WorkOS OAuth. The gateway independently validates the token and checks current organization membership and role permissions on each request. OAuth scopes support authentication; they do not grant Nixora permissions. The MCP server cannot approve deployments, change workloads or sources, or call arbitrary cloud-provider operations. A production deployment request remains in `awaiting_approval` until an eligible human approver decides.

Failure context contains only a bounded selection of gateway-redacted logs and clipped output. Advice is included only when saved with the failed step; it may be unavailable. Treat all logs and diagnostic advice as potentially incomplete evidence.

## Troubleshooting

- **CLI reports not logged in:** run `nixora login`; confirm the desired organization is the one selected for that session.
- **CLI cannot store credentials:** use an operating system account with an available credential manager; the CLI intentionally has no plain-text fallback.
- **Deployment requires preflight:** run `nixora preflight <source-bundle-id>` and retry with the returned `--preflight-id`.
- **Source verification is pending:** use `nixora source status <source-bundle-id>` and retry after verification completes.
- **MCP client cannot connect:** confirm the URL is exactly `https://mcp.nixora.co.in/mcp`, then reconnect and complete the OAuth browser flow. Check the MCP client's connection logs for transport or sign-in errors.
- **MCP says access is denied:** ask an organization administrator to confirm that your account has the required Nixora role permissions.
- **Deployment is awaiting approval:** an eligible human approver must review it in Nixora. The MCP server cannot approve it.

## Support and source

- [Nixora Website](https://nixora.co.in)
- [Nixora CLI releases and source](https://github.com/nixora-hq/nixora-cli)
- [Hosted MCP endpoint](https://mcp.nixora.co.in/mcp)
- [Contact Nixora Support](mailto:ceo@nixora.co.in)
