DROP TABLE IF EXISTS "__D1BatchGuard";

CREATE TABLE "__D1BatchGuard" (
    "checkout" TEXT UNIQUE,
    "order" TEXT UNIQUE,
    "payment" TEXT UNIQUE,
    "product" TEXT UNIQUE,
    "profile" TEXT UNIQUE
);

INSERT INTO "__D1BatchGuard" ("checkout", "order", "payment", "product", "profile")
VALUES ('assertion', 'assertion', 'assertion', 'assertion', 'assertion');
