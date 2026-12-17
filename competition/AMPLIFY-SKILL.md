# AWS Agent Toolkit evidence

## Installation before application development

On December 14, 2026 the official **aws-amplify** skill (metadata version 3) was installed into the local Codex skills directory from the [AWS Agent Toolkit repository at the selected commit](https://github.com/aws/agent-toolkit-for-aws/tree/44524aae301a4b49ca9d1697ded693f9977d5a31/skills/core-skills/aws-amplify). AWS documents the [individual GitHub installation method](https://docs.aws.amazon.com/agent-toolkit/latest/userguide/skills.html). This was a direct install with the Codex skill installer, not a CLI-managed skill installation.

Redacted command and captured output, with the local home and installer paths shortened for privacy.

```text
python <skill-installer>/scripts/install-skill-from-github.py --repo aws/agent-toolkit-for-aws --path skills/core-skills/aws-amplify --ref 44524aae301a4b49ca9d1697ded693f9977d5a31
Installed aws-amplify to <home>/.codex/skills/aws-amplify

git hash-object <home>/.codex/skills/aws-amplify/SKILL.md
23b005773deeeb1f9aa28e418687003275ea2734
```

The local Git blob ID matches the AWS tree entry. The SHA-256 of SKILL.md is `38837c007b7da897c8f87b6e5fddc9a0ae2149aeace2c375c3843be6e60ed1cd`. The installation included 98 Markdown references.

## Agent Toolkit verification on December 17, 2026

AWS CLI v2.43.7 also reported the AWS-managed installation for Codex. The following excerpt omits the home directory and unrelated skills.

```text
aws agent-toolkit list-installed-skills --agent codex
    "name": "aws-amplify",
    "path": "<home>/.agents/skills/aws-amplify/SKILL.md"
```

This copy's SHA-256 is `14ff3d0279a0b3cd783ef6f13881cd97fbfe05a9ff7fe2bf0679a6974cfff551`. Codex used its Gen 3 instructions to check the configured profile, list apps and check the proposed app name before deployment.

## How the skill influenced the build

The Amplify skill guided both the hosting configuration and the release checks for RowProof.

- **getting-started.md** guided the choice of Gen 3 for a Vite app, the read-only `aws amplifygen3 app list` check and the app name lookup before creating resources.
- **core-app.md** guided the [build configuration](../amplify.jsonc). Vite and Amplify both use `build/` as the output directory, with `npm ci` followed by `npm run build` for a source deployment.
- **core-routes.md** informed the SPA fallback in the configuration. Room links use fragments that keep organizer settings on the client.
- **deployment-deploy.md** guided [.amplifyignore](../.amplifyignore), the preview-first sequence and the requirement to verify the CLI-reported URL. Credentials, local tools, test screenshots and research PDFs are excluded.

## First release

On December 17, 2026 the AWS CLI published a prebuilt ZIP to the preview environment in Mumbai. A signed-out browser checked row changes, a 1920 × 1080 PNG download, a shared room link and the mobile room test. The same ZIP was then deployed to [production](https://rowproof.amplify.app). The [live check](../checks/live.mjs) can be rerun against either environment.
