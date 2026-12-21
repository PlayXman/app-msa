import {
  describe,
  test,
  expect,
  jest,
  beforeEach,
  afterEach,
} from "@jest/globals";
import { CallableRequest, HttpsError } from "firebase-functions/https";
import * as logger from "firebase-functions/logger";
import { isEmulatorEnvironment, enforceAuthentication } from "./utils";

jest.mock("firebase-functions/logger", () => ({
  info: jest.fn(),
}));

describe("functions utils", () => {
  const originalEmulator = process.env.FUNCTIONS_EMULATOR;

  beforeEach(() => {
    jest.clearAllMocks();
    delete process.env.FUNCTIONS_EMULATOR;
  });

  afterEach(() => {
    if (originalEmulator === undefined) {
      delete process.env.FUNCTIONS_EMULATOR;
    } else {
      process.env.FUNCTIONS_EMULATOR = originalEmulator;
    }
  });

  describe("isEmulatorEnvironment", () => {
    test('should return true when FUNCTIONS_EMULATOR is "true"', () => {
      process.env.FUNCTIONS_EMULATOR = "true";
      expect(isEmulatorEnvironment()).toBe(true);
    });

    test('should return false when FUNCTIONS_EMULATOR is unset or not "true"', () => {
      expect(isEmulatorEnvironment()).toBe(false);

      process.env.FUNCTIONS_EMULATOR = "false";
      expect(isEmulatorEnvironment()).toBe(false);
    });
  });

  describe("enforceAuthentication", () => {
    test("should log info and return without throwing in emulator mode even without auth", () => {
      process.env.FUNCTIONS_EMULATOR = "true";
      const request = {} as CallableRequest;

      expect(() => enforceAuthentication(request)).not.toThrow();
      expect(logger.info).toHaveBeenCalledWith(
        "Emulator environment detected, skipping authentication enforcement",
      );
    });

    test("should throw unauthenticated HttpsError when auth is missing outside emulator", () => {
      const requestWithoutAuth = {} as CallableRequest;
      const requestWithoutUid = { auth: {} } as CallableRequest;

      expect(() => enforceAuthentication(requestWithoutAuth)).toThrow(
        HttpsError,
      );
      expect(() => enforceAuthentication(requestWithoutAuth)).toThrow(
        "No user authenticated",
      );
      expect(() => enforceAuthentication(requestWithoutUid)).toThrow(
        HttpsError,
      );
    });

    test("should return without throwing when request.auth.uid is present", () => {
      const request = {
        auth: { uid: "user-123" },
      } as CallableRequest;

      expect(() => enforceAuthentication(request)).not.toThrow();
      expect(logger.info).not.toHaveBeenCalled();
    });
  });
});
