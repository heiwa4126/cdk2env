import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { escapeShellValue, generateVariableName, sanitizeVariableName } from "../src/utils.ts";

describe("sanitizeVariableName", () => {
	it("should convert to uppercase", () => {
		assert.equal(sanitizeVariableName("mystack"), "MYSTACK");
	});

	it("should replace hyphens with underscores", () => {
		assert.equal(sanitizeVariableName("my-stack-dev"), "MY_STACK_DEV");
	});

	it("should replace dots with underscores", () => {
		assert.equal(sanitizeVariableName("bucket.name"), "BUCKET_NAME");
	});

	it("should replace special characters with underscores", () => {
		assert.equal(sanitizeVariableName("URL-Address"), "URL_ADDRESS");
		assert.equal(sanitizeVariableName("test@123#abc"), "TEST_123_ABC");
	});

	it("should handle numbers", () => {
		assert.equal(sanitizeVariableName("Stack123"), "STACK123");
	});
});

describe("escapeShellValue", () => {
	it("should escape single quotes", () => {
		assert.equal(escapeShellValue("It's a test"), "It'\\''s a test");
	});

	it("should handle multiple single quotes", () => {
		assert.equal(escapeShellValue("'don't' can't"), "'\\''don'\\''t'\\'' can'\\''t");
	});

	it("should not modify strings without single quotes", () => {
		assert.equal(escapeShellValue("hello world"), "hello world");
		assert.equal(escapeShellValue("$(whoami)"), "$(whoami)");
	});

	it("should handle double quotes (no escaping needed in single quotes)", () => {
		assert.equal(escapeShellValue('She said "Hello"'), 'She said "Hello"');
	});
});

describe("generateVariableName", () => {
	it("should generate correct variable name with default prefix", () => {
		assert.equal(generateVariableName("MyStack", "ApiEndpoint"), "CDK_MYSTACK_APIENDPOINT");
	});

	it("should use custom prefix", () => {
		assert.equal(generateVariableName("MyStack", "ApiEndpoint", "APP_"), "APP_MYSTACK_APIENDPOINT");
	});

	it("should handle special characters in stack and key names", () => {
		assert.equal(
			generateVariableName("my-stack-dev", "bucket.name"),
			"CDK_MY_STACK_DEV_BUCKET_NAME"
		);
	});

	it("should handle numeric characters", () => {
		assert.equal(generateVariableName("Stack123", "Output456"), "CDK_STACK123_OUTPUT456");
	});
});
