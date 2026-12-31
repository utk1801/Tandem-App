# Process a Tandem account deletion request

The [account-deletion page](https://tandem-api-vg22.onrender.com/account-deletion) directs requests to the Tandem support inbox. The same page is available in the app under **You → Account → Request account deletion**.

1. Resolve the account in Supabase Authentication by its registered email. Reply to that address asking for explicit confirmation of permanent deletion. Wait for the reply. Keep the verified UUID and email together. Avoid requesting passwords or sign-in codes.
2. Tell the account holder that owned shared records disappear for the connected partner, and their contributions on the partner’s lists will be removed. Verify the Supabase project before processing the request.
3. Ban the verified account in Supabase Authentication so it cannot get new sessions. Wait out the configured access token lifetime after the ban. Then in Supabase Storage, remove all objects in the private `list-media` bucket under the exact `<verified user UUID>/` prefix. Use the Storage dashboard or Storage API. Check that the folder is empty.
4. In the SQL editor, replace both placeholders with the verified account details and run the transaction below. Keep the exact UUID/email check. The transaction deletes contributions on surviving lists before the auth-user cascade, strips deleted photo references from surviving rows, and removes the deleted account from list sharing arrays. The schema’s foreign keys remove the profile, owned content, authored comments, push registrations, and partner link.
5. Verify that the auth user and their profile are gone and that their storage prefix is still empty. Confirm completion through the original support thread.

```sql
begin;

do $$
declare
  account_id uuid := 'REPLACE_WITH_VERIFIED_UUID';
  account_email text := 'REPLACE_WITH_VERIFIED_EMAIL';
begin
  perform 1
    from auth.users
    where id = account_id and lower(email) = lower(account_email)
    for update;
  if not found then
    raise exception 'The verified email and account ID must match';
  end if;

  delete from public.list_items where created_by = account_id;

  update public.list_items
    set media_uri = null
    where starts_with(media_uri, account_id::text || '/');

  update public.lists
    set shared_with = array_remove(shared_with, account_id)
    where account_id = any(shared_with);

  delete from auth.users where id = account_id;
end
$$;

commit;
```

Manage backups, security records and support correspondence under the retention rules that apply to the deployment. The active data removal above does not purge managed infrastructure backups or records a user sent to an external service.
