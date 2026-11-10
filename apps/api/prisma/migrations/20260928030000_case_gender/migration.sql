ALTER TABLE visa_cases ADD COLUMN gender text CHECK (gender IN ('male','female'));
ALTER TABLE txt_import_candidates ADD COLUMN gender text CHECK (gender IN ('male','female'));
