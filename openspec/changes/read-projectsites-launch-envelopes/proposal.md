## Why

The ProjectSites creation route returns the site under data and its workflow route returns data.workflow_status. The launch tool cannot read these responses. An operator may recreate a site after an uncertain result or follow deployment advice from mismatched status evidence.

## What changes

Read native responses and retain legacy formats. Require matching site identity and verified workflow completion before recommending deployment. Direct uncertain creation to a read before any retry.
