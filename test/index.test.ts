import assert from "node:assert/strict";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import { convertOutputsToShell } from "../src/index.ts";

const TEMP_DIR = join(process.cwd(), "test", "temp");
const FIXTURES_DIR = join(process.cwd(), "test", "fixtures");

describe("convertOutputsToShell", () => {
	beforeEach(async () => {
		await mkdir(TEMP_DIR, { recursive: true });
	});

	afterEach(async () => {
		const files = [
			"output1.sh",
			"special.sh",
			"empty.sh",
			"custom-prefix.sh",
			"non-existent.json",
			"output.sh",
			"array.json"
		];
		await Promise.all(files.map((file) => rm(join(TEMP_DIR, file), { force: true })));
	});

	it("should convert standard CDK outputs to shell format", async () => {
		const inputPath = join(FIXTURES_DIR, "sample1.json");
		const outputPath = join(TEMP_DIR, "output1.sh");

		await convertOutputsToShell({ inputPath, outputPath });

		const output = await readFile(outputPath, "utf-8");

		assert.ok(output.includes("#!/usr/bin/env bash"));
		assert.ok(
			output.includes(
				"export CDK_MYSTACK_APIENDPOINT='https://abc123.execute-api.us-east-1.amazonaws.com'"
			)
		);
		assert.ok(output.includes("export CDK_MYSTACK_BUCKETNAME='my-bucket-abc123'"));
		assert.ok(
			output.includes(
				"export CDK_MYSTACK_FUNCTIONARN='arn:aws:lambda:us-east-1:123456789012:function:my-func'"
			)
		);
		assert.ok(
			output.includes("export CDK_ANOTHERSTACK_DATABASEURL='postgres://user:pass@host:5432/db'")
		);
	});

	it("should handle special characters correctly", async () => {
		const inputPath = join(FIXTURES_DIR, "special-chars.json");
		const outputPath = join(TEMP_DIR, "special.sh");

		await convertOutputsToShell({ inputPath, outputPath });

		const output = await readFile(outputPath, "utf-8");

		// Check single quote escaping
		assert.ok(output.includes("export CDK_STACK_MESSAGE='It'\\''s a test! $(whoami)'"));

		// Check double quotes (should be preserved in single quotes)
		assert.ok(output.includes("export CDK_STACK_QUOTE='She said \"Hello\"'"));

		// Check sanitized variable names
		assert.ok(output.includes("export CDK_MY_STACK_DEV_BUCKET_NAME='test-bucket'"));
		assert.ok(output.includes("export CDK_MY_STACK_DEV_URL_ADDRESS='https://example.com'"));
	});

	it("should handle empty outputs", async () => {
		const inputPath = join(FIXTURES_DIR, "empty.json");
		const outputPath = join(TEMP_DIR, "empty.sh");

		await convertOutputsToShell({ inputPath, outputPath });

		const output = await readFile(outputPath, "utf-8");

		assert.ok(output.includes("#!/usr/bin/env bash"));
		assert.ok(output.includes("# Auto-generated from CDK outputs.json"));
		// Should have header but no export statements
		assert.equal(output.match(/export /g), null);
	});

	it("should use custom prefix", async () => {
		const inputPath = join(FIXTURES_DIR, "sample1.json");
		const outputPath = join(TEMP_DIR, "custom-prefix.sh");

		await convertOutputsToShell({ inputPath, outputPath, prefix: "APP_" });

		const output = await readFile(outputPath, "utf-8");

		assert.ok(output.includes("export APP_MYSTACK_APIENDPOINT="));
		assert.ok(output.includes("export APP_ANOTHERSTACK_DATABASEURL="));
	});

	it("should throw error for non-existent input file", async () => {
		const inputPath = join(TEMP_DIR, "non-existent.json");
		const outputPath = join(TEMP_DIR, "output.sh");

		await assert.rejects(convertOutputsToShell({ inputPath, outputPath }), /Input JSON not found:/);
	});

	it("should throw error for invalid JSON", async () => {
		const inputPath = join(FIXTURES_DIR, "invalid.json");
		const outputPath = join(TEMP_DIR, "output.sh");

		await assert.rejects(convertOutputsToShell({ inputPath, outputPath }), /Invalid JSON:/);
	});

	it("should throw error for non-object root structure", async () => {
		const inputPath = join(TEMP_DIR, "array.json");
		const outputPath = join(TEMP_DIR, "output.sh");

		await writeFile(inputPath, "[]", "utf-8");

		await assert.rejects(
			convertOutputsToShell({ inputPath, outputPath }),
			/Unexpected JSON root structure/
		);
	});
});
