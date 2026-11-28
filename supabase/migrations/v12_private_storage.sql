-- v12: private photos and documents, upload limits on every bucket.
-- Photos and documents were public buckets: anyone with a link could open them forever.
-- Now they are private. Staff get signed links through their own session and storage policies
-- (photos: work_folder, docs: staff_folder, unchanged). The client portal gets signed links from the
-- client-files Edge Function, which checks the private project token.
update storage.buckets
   set public = false,
       file_size_limit = 52428800,                         -- 50 MB, same as VMAX for videos in admin.js
       allowed_mime_types = array['image/*', 'video/*']
 where id = 'photos';

update storage.buckets
   set public = false,
       file_size_limit = 20971520,                         -- 20 MB, same check as the PDF upload in admin.js
       allowed_mime_types = array['application/pdf']
 where id = 'docs';

update storage.buckets
   set file_size_limit = 15728640,                         -- 15 MB
       allowed_mime_types = array['image/*', 'application/pdf']
 where id = 'receipts';
