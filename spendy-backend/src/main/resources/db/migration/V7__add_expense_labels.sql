CREATE TABLE expense_labels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(60) NOT NULL,
    normalized_name VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE expense_label_links (
    expense_id UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
    label_id UUID NOT NULL REFERENCES expense_labels(id) ON DELETE CASCADE,
    PRIMARY KEY (expense_id, label_id)
);

CREATE INDEX idx_expense_label_links_label ON expense_label_links (label_id);
