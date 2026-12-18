# n8n-nodes-fashn

This is an n8n community node for [FASHN](https://fashn.ai), the AI agent for fashion e-commerce. Send a prompt and up to 6 product photos, and the FASHN Agent returns on-model photos, packshots, lookbooks, edits, or fashion videos.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

[Installation](#installation) · [Operations](#operations) · [Credentials](#credentials) · [Usage](#usage) · [Compatibility](#compatibility) · [Resources](#resources) · [Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation, and install `n8n-nodes-fashn`.

## Operations

**Agent**

- **Create Images**: make images from a prompt and up to 6 images. The Agent picks the workflow (try-on, product to model, model creation and swap, edits, background changes, packshots, upscaling, background removal) and returns every image it made.
- **Create Videos**: make up to 8 videos from a prompt and up to 6 images, used as a start frame, start and end frames, or references.
- **Get Run**: get the status and results of a run, for example one started with **Wait for Completion** turned off.

**Account**

- **Get Credits**: get your organization's credit balance.

**Virtual Try-On**

- **Start**: start a single try-on with a model image and a garment image, and return its prediction ID.

## Credentials

1. Sign in to the [FASHN app](https://app.fashn.ai).
2. Open **Developer API** → **API Keys** and create a key.
3. In n8n, create a **FASHN API** credential and paste the key.

Requests use your organization's FASHN credits, the same credits you use in the app, at [API prices](https://help.fashn.ai/plans-and-pricing/api-pricing).

## Usage

- **Prompts**: describe the result in plain language and refer to images by position ("the first image") or by what they show, for example: *Put the jacket in the first image on a model in a bright studio, full body, front view.*
- **Images**: add each image as a public URL or a base64 data URI (JPEG, PNG, or WebP).
- **Waiting**: by default the node waits for the run to end (up to 10 minutes for images and 20 for videos; change it under **Max Wait**). Turn off **Wait for Completion** to get the run ID right away, then use **Get Run** or a **Webhook URL**.
- **Output**: with **Simplify** on, each item has `id`, `status`, `results` (the links of the finished images or videos), `credits_used`, and `error`. Turn it off to get every step of the run.
- **AI agents**: the node can be used as a tool by n8n AI Agent nodes.

To use FASHN from an MCP client instead, see the [FASHN MCP server](https://docs.fashn.ai/getting-started/mcp-server).

## Compatibility

Built with `@n8n/node-cli` for current n8n versions. Version 1.1 of the node adds the Agent and Account resources. Workflows saved with version 1 keep working unchanged.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [FASHN Agent API quickstart](https://docs.fashn.ai/getting-started/agent-quickstart)
- [FASHN API reference](https://docs.fashn.ai/)

## Version history

#### 0.2.0

- Add the Agent resource (Create Images, Create Videos, Get Run) and the Account resource (Get Credits)
- Node version 1.1 opens on the Agent and moves optional try-on settings into Options. Version 1 workflows are unchanged
- Light and dark icons, and publishing from GitHub Actions with npm provenance

#### 0.1.2

- Remove the use of setTimeout in the node source code

#### 0.1.1

- Remove the FASHN SDK dependency and call the API directly (community nodes cannot have dependencies)

#### 0.1.0

- Initial release with virtual try-on
