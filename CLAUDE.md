# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an AI Prompt Input application - a template management tool for AI prompts. It allows users to create, edit, and manage prompt templates with variable substitution support. The app uses a three-panel layout (template list, editor, global variables) and persists data to localStorage.

## Commands

This project uses **pnpm** as the package manager:

```bash
pnpm dev      # Start development server (http://localhost:3000)
pnpm build    # Build for production
pnpm start    # Start production server
pnpm lint     # Run ESLint
pnpm add ...  # Install dependencies
```

## Architecture

### Technology Stack
- **Framework**: Next.js 16.1.6 with App Router (React 19.2.3)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4 with `@tailwindcss/typography`
- **State**: React Context API (`StorageProvider`) wrapping localStorage
- **Theme**: `next-themes` for dark/light mode
- **Markdown**: `react-markdown` with remark-gfm and rehype-raw

### Core Architecture Pattern

The app follows a **layered architecture**:

1. **Storage Layer** (`lib/storage.ts`): `LocalStorage` class implementing `IStorage` interface
   - All data operations go through this layer
   - Uses localStorage with keys: `prompt-input-global-variables`, `prompt-input-templates`
   - Singleton pattern: `export const storage = new LocalStorage()`

2. **Context Layer** (`components/providers/storage-provider.tsx`): `StorageProvider`
   - Wraps the entire app in `app/layout.tsx`
   - Provides `useStorage()` hook for components
   - Maintains React state sync with localStorage

3. **Component Layer**: React components consume data via `useStorage()`

### Data Model

Key types in `lib/types.ts`:
- `PromptTemplate`: `{ id, title, content, variables[], createdAt, updatedAt }`
- `GlobalVariables`: `Record<string, { value: string }>`
- `TemplateVariable`: `{ key, value }`
- `ExportData`: Versioned JSON export/import format

### Variable System

Variables use `{{variable_name}}` syntax defined in `lib/template-utils.ts`:

- `replaceVariables()`: Replaces variables, global takes priority over local
- `extractVariableKeys()`: Extracts all variable keys from content
- `separateVariables()`: Separates global vs local variable keys
- `parseContentWithVariables()`: Returns typed blocks for preview rendering

**Variable replacement priority**: Global variables → Template-specific variables → Unreplaced (keeps `{{var}}` syntax)

### Application Layout

Main page (`app/page.tsx`) structure:
```
┌─────────────────────────────────────────────────┐
│ Header (with theme toggle, import/export)      │
├──────────┬──────────────────────┬───────────────┤
│ Template │   Markdown Editor    │  Global Vars  │
│  List    │   (with preview)     │    Panel      │
│  (256px) │      (flex-1)        │    (288px)    │
└──────────┴──────────────────────┴───────────────┘
```

### Component Structure

- `components/template-list.tsx`: Sidebar for template CRUD
- `components/markdown-editor.tsx`: Main editor with preview toggle, auto-save
- `components/variable-panel.tsx`: Global variables management
- `components/import-export-dialog.tsx`: JSON export/import
- `components/ui/`: shadcn-style UI components (button, input, label, scroll-area, textarea)

### Key Implementation Details

1. **Auto-save**: Templates auto-save on edit with debouncing
2. **ID generation**: `template-${timestamp}-${random}` format
3. **SSR safety**: Storage operations check `typeof window === 'undefined'`
4. **Data version**: Export format includes `version: '1.0.0'` for future compatibility

## File Locations

- `app/layout.tsx`: Root layout with providers (StorageProvider, ThemeProvider)
- `app/page.tsx`: Main page with three-panel layout
- `lib/types.ts`: All TypeScript interfaces
- `lib/storage.ts`: LocalStorage implementation
- `lib/template-utils.ts`: Variable replacement utilities
- `components/providers/`: Context providers
- `components/ui/`: Reusable UI components
