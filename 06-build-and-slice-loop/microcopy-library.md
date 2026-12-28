---
name: "Microcopy Library"
version: "3.0.0"
updated: "2026-12-14"
description: "Choose clear buttons, errors, confirmations and progress messages. Includes an English dictionary, a tested formatter and a React save flow."
---

# Microcopy Library

Use plain language and sentence case. Choose the actual object and next step for the screen. Save playful language for low-risk moments. Read the result aloud with a user trying to complete the task.

## Dictionary

Save this English example as `copy.json`. Replace sample objects, destinations and policies with ones the product actually supports.

```json
{
  "buttons": {
    "submit": "Submit application",
    "cancel": "Cancel",
    "save": "Save changes",
    "confirm": "Confirm",
    "next": "Next",
    "previous": "Back",
    "close": "Close",
    "retry": "Try again",
    "upgrade": "Upgrade plan",
    "download": "Download report",
    "share": "Share project",
    "copy": "Copy link",
    "create": "Create project",
    "edit": "Edit project",
    "publish": "Publish page",
    "archive": "Archive project",
    "invite": "Invite member",
    "connect": "Connect account",
    "disconnect": "Disconnect account",
    "export": "Export data",
    "import": "Import data",
    "enable": "Enable alerts",
    "disable": "Disable alerts",
    "delete": "Delete project"
  },
  "errors": {
    "generic": "We couldn't confirm the result. Check the activity log.",
    "request_failed": "We couldn't load this page. Reload the page.",
    "network": "Can't reach the service. Check your connection.",
    "timeout": "We couldn't confirm the save. Check the latest version before trying again.",
    "rate_limit": "Too many requests. Wait before trying again.",
    "forbidden": "You need permission to view this project. Contact the owner.",
    "not_found": "We couldn't find this project. Check the link.",
    "validation": "Review the errors listed below.",
    "conflict": "The saved version has changed. Compare versions before saving.",
    "server": "The service is unavailable. Try again later.",
    "upload_failed": "Upload failed. Check the file requirements.",
    "payment_failed": "Payment failed. Review your payment method."
  },
  "empty_states": {
    "generic": "No projects yet. Create a project to get started.",
    "no_results": "No results for these filters. Clear filters to see all results.",
    "search_empty": "No matches. Try a different search.",
    "inbox_empty": "No messages.",
    "notifications_empty": "No notifications.",
    "team_empty": "No other members. Invite a teammate.",
    "activity_empty": "No activity yet. Project changes will appear here.",
    "files_empty": "No files yet. Upload a file.",
    "comments_empty": "No comments yet. Add a comment.",
    "analytics_empty": "No data for these dates. Choose a different date range."
  },
  "loading": {
    "generic": "Loading…",
    "processing": "Processing request…",
    "saving": "Saving changes…",
    "uploading": "Uploading file…",
    "generating": "Generating report…",
    "deploying": "Deploying site…",
    "syncing": "Syncing changes…",
    "searching": "Searching…",
    "calculating": "Calculating total…",
    "connecting": "Connecting account…",
    "queued": "Save queued."
  },
  "success": {
    "generic": "Done.",
    "complete": "Setup complete.",
    "saved": "Changes saved.",
    "deleted": "Project deleted.",
    "updated": "Project updated.",
    "sent": "Message sent.",
    "published": "Page published.",
    "copied": "Link copied.",
    "connected": "Account connected.",
    "imported": "Import complete. Review the results.",
    "deployed": "Deployment complete.",
    "invited": "Invitation sent."
  },
  "tooltips": {
    "required_field": "Required",
    "password_strength": "View password requirements",
    "file_size": "Maximum file size is {{maxSize}}.",
    "keyboard_shortcut": "Shortcut — {{key}}",
    "feature_locked": "Available on the Pro plan.",
    "auto_save": "Automatic saving is on.",
    "markdown_support": "Supports Markdown.",
    "drag_to_reorder": "Drag to reorder or use Move up and Move down.",
    "click_to_copy": "Copy link",
    "external_link": "Opens in a new tab"
  },
  "form_labels": {
    "email": "Email address",
    "password": "Password",
    "confirm_password": "Confirm password",
    "name": "Full name",
    "company": "Company",
    "phone": "Phone number",
    "message": "Message",
    "subject": "Subject",
    "url": "Website address",
    "search": "Search projects",
    "username": "Username",
    "bio": "About you",
    "address": "Street address",
    "city": "City",
    "zip": "ZIP code"
  },
  "confirmations": {
    "delete": "Permanently delete this project and its files?",
    "discard_changes": "Discard unsaved changes?",
    "leave_page": "Leave without saving your changes?",
    "cancel_subscription": "Cancel this subscription?",
    "remove_member": "Remove {{name}} from this team?",
    "publish": "Publish this page to the public site?",
    "disconnect": "Disconnect {{service}} from this workspace?",
    "bulk_delete": "Items to delete permanently — {{count}}"
  },
  "not_found": {
    "page": "Page not found. Check the address or go to the home page.",
    "page_alt": "We couldn't find that page. Try searching the site.",
    "resource": "We couldn't find this item. Check the link.",
    "link_expired": "This link has expired. Request a new link."
  },
  "auth": {
    "login_heading": "Sign in",
    "signup_heading": "Create an account",
    "logout_confirm": "Sign out?",
    "forgot_password": "Forgot your password?",
    "reset_sent": "If this address matches an account, check your email for reset instructions.",
    "password_changed": "Password changed.",
    "verify_email": "Follow the link in your email to verify your address.",
    "session_expired": "Your session expired. Sign in again.",
    "account_locked": "Minutes until you can try again — {{minutes}}",
    "magic_link_sent": "If this address is eligible, check your email for a sign-in link.",
    "sso_redirect": "Redirecting to {{provider}}…",
    "welcome_new": "Welcome. Set up your workspace."
  },
  "status": {
    "online": "Connected",
    "offline": "Offline",
    "maintenance": "Maintenance in progress. Check the status page for updates.",
    "degraded": "Some features are unavailable. Check the status page.",
    "beta": "Beta feature. Send feedback.",
    "deprecated": "This feature is being retired. Read the migration guide."
  }
}
```

## Usage Rules

- Prefer an explicit verb and object. Use generic actions only with clear context. For permanent deletion show the project name, scope and recovery policy next to Delete project. Offer Cancel and focus it first.
- Keep visible labels and required hints beside inputs. Link field errors to controls and focus a linked summary after invalid submission. Show actual password requirements and upload limits before input.
- Keep tooltips optional. Support focus, hover and Escape. Provide real Move up and Move down buttons alongside drag controls.
- Distinguish a successful empty result from a failed request. Offer the relevant action, such as Clear filters. Give missing pages working home or search links and return HTTP 404.
- Announce meaningful changes in a mounted status region. Show progress only while work continues. Verify publication, clipboard writes and delivery separately. A queued request can still fail.
- Preserve edits during conflicts. Offer a comparison before overwrite. For an uncertain payment, check its status before another attempt. Use a verified retry delay when provided.
- Match reset responses across account outcomes. Show lockout timing only when appropriate and known. Derive service status from measured health. A browser connectivity flag alone is unreliable.
- Show the effective cancellation date and access changes before confirmation. Reserve permanent deletion messages for irreversible actions.
- Translate complete messages. Use locale-specific plural rules for counted nouns. Check narrow layouts at 320 CSS pixels with longer translations and zoom. Keep the full action and recovery text visible.

## Implementation Pattern

Save as `copy.mjs`. Use reviewed message templates and pass display values as plain text. This English formatter accepts simple named tokens. Use the shared localization library for production translations.

```js
export function translator(dictionary) {
  return (group, key, values = {}) => {
    if (!Object.hasOwn(dictionary, group) || !Object.hasOwn(dictionary[group], key)) {
      throw new Error('Unknown message');
    }
    return dictionary[group][key].replace(/{{([a-zA-Z]+)}}/g, (_, name) => {
      if (!Object.hasOwn(values, name)) throw new Error('Missing ' + name);
      const value = values[name];
      if (name === 'count' || name === 'minutes') {
        if (!Number.isSafeInteger(value) || value < 1) throw new Error('Invalid ' + name);
        return new Intl.NumberFormat('en-US').format(value);
      }
      if (typeof value !== 'string' || !value.trim()) throw new Error('Invalid ' + name);
      return value;
    });
  };
}

export function saveMessage(t, state) {
  switch (state) {
    case 'idle': return '';
    case 'saving': return t('loading', 'saving');
    case 'queued': return t('loading', 'queued');
    case 'saved': return t('success', 'saved');
    case 'conflict': return t('errors', 'conflict');
    default: return t('errors', 'timeout');
  }
}
```

## React Integration

In a Vite component, pass the current save state from the parent. Use `queued` for HTTP 202 and `saved` only after the server confirms persistence for this revision. Keep unresolved states blocked until the parent reconciles the outcome or offers conflict resolution.

```jsx
import dictionary from './copy.json';
import { translator, saveMessage } from './copy.mjs';

const t = translator(dictionary);

export function SaveControls({ state, onSave }) {
  return (
    <>
      <button type="button" disabled={state !== 'idle'} onClick={onSave}>
        {t('buttons', 'save')}
      </button>
      <p role="status">{saveMessage(t, state)}</p>
    </>
  );
}
```

Return to `idle` on a fresh edit after success. Keep the status region mounted and render messages as text. Verify with a keyboard and screen reader that success is announced once and that unresolved saves have a reachable review action.
