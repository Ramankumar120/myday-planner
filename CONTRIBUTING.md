# Contributing Guidelines

Thank you for your interest in contributing to **MyDay Planner**! 🚀

We welcome contributions from developers of all experience levels. Whether you're fixing bugs, improving the UI, adding features, or updating documentation, your contributions are valuable.

Please read these guidelines before submitting your contribution.

## 1. Getting Started

Before contributing, make sure you have installed the following tools:

- Git
- Node.js (LTS version recommended)
- npm
- Visual Studio Code
- PostgreSQL
- Docker Desktop (if required)
- GitHub Account

Make sure all tools are properly installed and configured on your system.

## 2. Fork and Clone the Repository

1. Visit the official repository:
   https://github.com/Ramankumar120/myday-planner

2. Click the **Fork** button to create your own copy.

3. Clone your fork:

```bash
git clone https://github.com/YOUR_USERNAME/myday-planner.git
cd myday-planner
```

4. Add the original repository as upstream:

```bash
git remote add upstream https://github.com/Ramankumar120/myday-planner.git
```

5. Verify your remote repositories:

```bash
git remote -v
```

Replace `YOUR_USERNAME` with your GitHub username.

## 3. Install Dependencies

Install the project dependencies using npm:

```bash
npm install
```

If the project contains separate frontend and backend applications, navigate to their respective directories and install dependencies as mentioned in their README files.

## 4. Configure Environment Variables

Before running the project:

1. Check the available `.env.example` files.
2. Create your local `.env` file.
3. Add the required database and application configurations.
4. Never upload sensitive information to GitHub.

**Important:** Never commit passwords, API keys, JWT secrets, database credentials, or private configuration files.

## 5. Create a New Branch

Always create a separate branch before making changes.

```bash
git checkout -b feature/your-feature-name
```

Examples:

- `feature/ai-schedule-assistant`
- `feature/task-management`
- `fix/responsive-navbar`
- `fix/task-validation`
- `docs/update-readme`

Use meaningful branch names that describe your contribution.

## 6. Make Your Changes

While contributing, follow these practices:

- Follow the existing project structure.
- Write clean, readable, and maintainable code.
- Use meaningful variable and function names.
- Follow existing coding conventions.
- Avoid unnecessary dependency changes.
- Keep the application responsive across devices.
- Preserve existing functionality.
- Add comments where necessary.
- Avoid committing unnecessary files.

## 7. Run and Test the Project

Before submitting your contribution:

- Run the application locally.
- Check for TypeScript and JavaScript errors.
- Test the affected features.
- Check for build failures.
- Verify responsive layouts.
- Test API functionality where applicable.
- Ensure existing functionality is not broken.

Run the appropriate development and testing commands mentioned in the project README.

## 8. Commit Your Changes

Use clear and meaningful commit messages.

```bash
git add .
git commit -m "feat: add new feature description"
```

Examples:

```bash
git commit -m "fix: resolve task validation issue"
git commit -m "docs: update contributing guidelines"
git commit -m "feat: improve dashboard UI"
```

Push your branch to your fork:

```bash
git push origin feature/your-feature-name
```

## 9. Submit a Pull Request

After pushing your changes:

1. Visit the original MyDay Planner repository.
2. Open the Pull Requests section.
3. Click **New Pull Request** or **Compare & Pull Request**.
4. Select your branch as the source.
5. Select the original repository's `main` branch as the destination.
6. Provide a clear title and description.
7. Explain what you changed and why.
8. Include screenshots for UI-related changes.
9. Link related issues using `Closes #ISSUE_NUMBER` when applicable.
10. Submit your Pull Request.

Wait for the maintainers to review your contribution.

## 10. Pull Request Guidelines

Please follow these guidelines:

- Keep Pull Requests focused and manageable.
- Submit only relevant changes.
- Avoid unrelated code modifications.
- Include screenshots for UI improvements.
- Explain how you tested your changes.
- Resolve merge conflicts before submission.
- Respond respectfully to review feedback.
- Update your Pull Request when requested by maintainers.

## 11. Coding Standards

To maintain code quality:

- Write reusable and modular components.
- Follow consistent formatting.
- Handle errors properly.
- Avoid duplicate code.
- Maintain proper folder organization.
- Use secure coding practices.
- Ensure compatibility with the existing technology stack.

## 12. Reporting Bugs and Suggesting Features

If you discover a bug or have an idea for improvement:

1. Check existing GitHub Issues to avoid duplicates.
2. Open a new issue if necessary.
3. Provide a clear and descriptive title.
4. Explain the problem or feature request.
5. Include steps to reproduce bugs.
6. Attach screenshots or error logs when helpful.

## 13. Communication

If you have questions, need clarification, or face difficulties while contributing, contact the project maintainers through the designated GitHub or community channels.

Please maintain a respectful, friendly, and collaborative environment.

## 14. License and Contribution Agreement

By submitting a contribution, you agree that your work may be distributed under the license applicable to this repository.

Please ensure that you have the right to submit all code, assets, and other materials included in your contribution.

## 15. Thank You!

Thank you for taking the time to contribute to **MyDay Planner**! ❤️

Every contribution helps make the project better.

**Let's plan smarter, stay productive, and build something amazing together!**

Happy Coding! 💻🚀

---

**Repository:** https://github.com/Ramankumar120/myday-planner

**Maintained by:** Raman Kumar
