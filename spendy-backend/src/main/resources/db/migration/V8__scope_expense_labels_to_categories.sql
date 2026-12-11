ALTER TABLE expense_labels
    ADD COLUMN category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
    DROP CONSTRAINT expense_labels_normalized_name_key,
    ADD CONSTRAINT expense_labels_category_normalized_name_key UNIQUE (category_id, normalized_name);

-- Keep the original label ID in one category and create a copy for each other category that used it.
-- Labels without any linked expenses have no category to infer and remain unassigned.
CREATE TEMP TABLE expense_label_category_map ON COMMIT DROP AS
SELECT label_id,
       category_id,
       CASE WHEN row_number() OVER (PARTITION BY label_id ORDER BY category_id) = 1
           THEN label_id
           ELSE gen_random_uuid()
       END AS category_label_id
FROM (
    SELECT DISTINCT links.label_id, expenses.category_id
    FROM expense_label_links links
    JOIN expenses ON expenses.id = links.expense_id
) AS label_usage;

UPDATE expense_labels labels
SET category_id = mapping.category_id
FROM expense_label_category_map mapping
WHERE labels.id = mapping.label_id
  AND mapping.label_id = mapping.category_label_id;

INSERT INTO expense_labels (id, name, normalized_name, category_id)
SELECT mapping.category_label_id, labels.name, labels.normalized_name, mapping.category_id
FROM expense_label_category_map mapping
JOIN expense_labels labels ON labels.id = mapping.label_id
WHERE mapping.label_id <> mapping.category_label_id;

UPDATE expense_label_links links
SET label_id = mapping.category_label_id
FROM expenses
JOIN expense_label_category_map mapping ON mapping.category_id = expenses.category_id
WHERE links.expense_id = expenses.id
  AND links.label_id = mapping.label_id
  AND mapping.label_id <> mapping.category_label_id;
