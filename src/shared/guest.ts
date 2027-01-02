// Until each page fetches only the edition it opens (the last step of #57), whoever tries A Village by Midnight has both editions on every page, for the
// two halves of the binder. page.ts asks, and waits, before it puts anything on the stand. Whoever plays Christmas never comes here.
// This is the one place where shared/ still reaches into an edition: then this file goes, and so do the two exceptions to the rule.
export async function invite() {
  // Each puts itself on the list (edition.ts), if it has not yet.
  await Promise.all([
    // oxlint-disable-next-line editions/apart
    import('../editions/christmas/index.ts'),
    // oxlint-disable-next-line editions/apart
    import('../editions/village/index.ts'),
  ]);
}
