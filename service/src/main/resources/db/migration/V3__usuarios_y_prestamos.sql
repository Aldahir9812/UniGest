ALTER TABLE app_users
    ADD COLUMN enabled BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN session_version BIGINT NOT NULL DEFAULT 0;

CREATE TABLE loans (
    id BIGINT NOT NULL AUTO_INCREMENT,
    resource_id BIGINT NOT NULL,
    borrower_id BIGINT NOT NULL,
    issued_by BIGINT NOT NULL,
    returned_by BIGINT,
    resource_code VARCHAR(40) NOT NULL,
    resource_name VARCHAR(100) NOT NULL,
    loaned_on DATETIME(6) NOT NULL,
    due_on DATE NOT NULL,
    returned_on DATETIME(6),
    active_resource_id BIGINT GENERATED ALWAYS AS (
        CASE WHEN returned_on IS NULL THEN resource_id ELSE NULL END
    ) STORED,
    PRIMARY KEY (id),
    UNIQUE KEY uq_loans_active_resource (active_resource_id),
    KEY idx_loans_borrower_history (borrower_id, id),
    CONSTRAINT fk_loans_resource FOREIGN KEY (resource_id) REFERENCES resources (id),
    CONSTRAINT fk_loans_borrower FOREIGN KEY (borrower_id) REFERENCES app_users (id),
    CONSTRAINT fk_loans_issuer FOREIGN KEY (issued_by) REFERENCES app_users (id),
    CONSTRAINT fk_loans_receiver FOREIGN KEY (returned_by) REFERENCES app_users (id),
    CONSTRAINT ck_loans_return CHECK ((returned_on IS NULL) = (returned_by IS NULL))
) DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_0900_ai_ci;
