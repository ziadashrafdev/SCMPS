INSERT INTO "fine_policies" ("violation_type", "amount")
VALUES
	('No Permit', 200),
	('Wrong Zone', 100),
	('Blocking a Road', 300)
ON CONFLICT ("violation_type")
DO UPDATE SET "amount" = EXCLUDED."amount";
