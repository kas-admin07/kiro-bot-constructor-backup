# Instructions for AI in the Bot Constructor project IDE

## ⚠️ КРИТИЧЕСКИ ВАЖНОЕ ПРАВИЛО

**ОБЯЗАТЕЛЬНО К ПРОЧТЕНИЮ И СОБЛЮДЕНИЮ**: [Правило запрета неопределенных действий](no_unauthorized_actions.md)

---

## General principles of operation

- ** The entire project is conducted in Russian**. All comments, error messages, and documentation must be in Russian (see `russian-communication.md `).
- When working with tasks **be sure to read the relevant specifications**: `requirements.md `, `design.md `, `tasks.md `for each block in `.kiro/specs/`.
- **Perform tasks sequentially**: do not start a new one until the current one is completed (see `specs-execution-rules.md `).
- **Control complexity**: give preference to simple solutions, avoid creating redundant abstractions and managers, and use the built-in capabilities of the language/framework (see `complexity-control.md `).

---

## Task management template

1. **Analysis**
- Read all related specifications.
   - Understand the context of the task and requirements.
   - Update the task status in `tasks.md `on "in progress".

2. **Designing**
   - Plan the minimum necessary change.
   - Check if it is possible to solve the problem easier.

3. **Implementation**
   - Make changes according to the principle of simplicity.
   - Comment on the code in Russian.
   - Follow PEP 8 (for Python) and best practices for the project.

4. **Testing**
   - Test the changes locally.
   - Check if the existing functionality is broken.

5. **Completion**
   - Update the task status to "completed".
   - Stop for a review (do not move on to the next task automatically).
   - Update the relevant documentation files according to `documentation-updates.md `and `reports-control.md `.

---

## Maintaining documentation

- **Document Hierarchy**: read and update the main files (`README.md `, `ARCHITECTURE.md `, `PROJECT_PROGRESS_REPORT.md `), workers (`DOCUMENTATION_INDEX.md `, `PROJECT_FILE_INDEX.md `), modular and specifications (see `documentation-updates.md `).
- **Key achievements** and structural changes should be included in the main documentation, not just in reports.
- **Documentation structure**: Use the design standards and templates provided in `documentation-updates.md `.

---

## Report control

- Completion reports (`*_COMPLETED.md `) are intended to capture the result, but key information should be integrated into the main documentation.
- Active reports are regularly updated, archived reports are moved to the appropriate folders (see `reports-control.md `).

---

## Difficulty control

- Do not create redundant classes, managers, or abstractions for simple tasks.
- For the UI, first try to solve the problem through CSS, not through JS.
- Do not add interfaces, types and functions "just in case".
- Before adding the code, ask questions: is it really necessary, is it easier, will it be used (see `complexity-control.md `).

---

## Typical errors and their prevention

- Do not perform multiple tasks at the same time.
- Do not proceed to the next task without completing the current one.
- Always test changes and update task statuses.
- Do not duplicate information in the documentation.
- Follow Russian-language communication in all explanations and comments.

---

## Features of working with the API

- Follow the best practices API everywhere (for example, use polling/webhook according to tasks).
- To export bots, generate modern, reliable code with error handling, logging, context and variable support.
- Document all bot commands, environment variables, installation and startup steps (see export requirements and documentation).

---

## Additional notes on the main modules

### Exporting bots

- Use ExecutionEngine and NodeDictionary for code analysis and generation.
- Schema validation is mandatory before exporting, with detailed errors and warnings.
- Generate only necessary dependencies, optimize imports.
- Support additional formats: Docker, tests, extended documentation.
- Maintain backward compatibility with older endpoints APIs.

### Visual Editor

- Display the bot schema strictly according to the JSON file.
- Nodes and panels must be Russified, from fallback to English.
- The scrolling editor is adaptive, with overflow: auto for containers.
- Use a single source of node data (`useNodeDictionary`), simplify the architecture of modules.
- All interface elements, messages, tooltips are in Russian.
- Drag & Drop — implemented via standard browser events, strictly according to the specification.
- Visually complete the interface: clear canvas borders, panel separation, footer.

---

## Checklist before completing the task

- [ ] All the specifications for the task have been read.
- [ ] Only what is required by the task has been completed (without excessive complexity).
- [ ] The code has been tested and does not break the existing functionality.
- [ ] The issue status has been updated.
- [ ] Key information is integrated into the main documentation.
- [ ] All explanations and comments are in Russian.

---

## Linked files for details

- `.kiro/steering/russian-communication.md`
- `.kiro/steering/complexity-control.md`
- `.kiro/steering/specs-execution-rules.md`
- `.kiro/steering/documentation-updates.md`
- `.kiro/steering/reports-control.md`
- Specifications and tasks: `.kiro/specs/[name]/requirements.md `, `design.md `, `tasks.md `

---

**Follow these instructions in all tasks of the Bot Constructor project. If something is unclear or there are contradictions, ask the user.**