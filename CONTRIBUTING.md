# Contributing

Open a bug report or feature request before starting a substantial change. For vulnerabilities, follow [the security policy](SECURITY.md).

Keep changes focused and preserve the dependency-free Node ESM implementation. Use UK spelling, straight quotes and readable code. Do not commit secrets, personal data or private reports.

Use Node 22 and run `node --test` before opening a pull request. Add unit tests for changed counting, rendering, escaping or failure behaviour. No dependency installation or build step is needed.

Describe the problem, the change and the checks you ran. Update the README when inputs, outputs or behaviour change. The CI self-test uses the network and needs the selected CLI release to be available.

Contributions are provided under the [MIT licence](LICENSE).
