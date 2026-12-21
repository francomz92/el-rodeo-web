import { describe, expect, it } from "vitest";

import {
    PasswordResetConfirmFormValidationSchema,
    PasswordResetConfirmValidationSchema,
    PasswordResetRequestValidationSchema,
} from "../src/features/auth/schemas/input/passwordReset.schemas";

const confirmInput = (overrides: Record<string, unknown> = {}) => ({
    email: "user@example.com",
    code: "481920",
    new_password: "N3wPassword!",
    ...overrides,
});

describe("PasswordResetRequestValidationSchema", () => {
    it("accepts a valid email", () => {
        const result = PasswordResetRequestValidationSchema.safeParse({ email: "user@example.com" });

        expect(result.success).toBe(true);
        expect(result.data).toEqual({ email: "user@example.com" });
    });

    it("rejects a malformed email", () => {
        const result = PasswordResetRequestValidationSchema.safeParse({ email: "no-es-un-email" });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(["email"]);
    });
});

describe("PasswordResetConfirmValidationSchema", () => {
    it("keeps a six-digit code as a string with leading zeros preserved", () => {
        const result = PasswordResetConfirmValidationSchema.safeParse(confirmInput({ code: "012345" }));

        expect(result.success).toBe(true);
        expect(result.data?.code).toBe("012345");
        expect(typeof result.data?.code).toBe("string");
    });

    it.each(["12345", "1234567", "abcdef", "12345a", "", " 481920"])(
        "rejects the code %j because it is not exactly six digits",
        (code) => {
            const result = PasswordResetConfirmValidationSchema.safeParse(confirmInput({ code }));

            expect(result.success).toBe(false);
            expect(result.error?.issues.some((issue) => issue.path[0] === "code")).toBe(true);
        },
    );

    it("accepts an 8-character password and a 50-character password", () => {
        for (const new_password of ["12345678", "x".repeat(50)]) {
            const result = PasswordResetConfirmValidationSchema.safeParse(confirmInput({ new_password }));

            expect(result.success).toBe(true);
        }
    });

    it("rejects a 7-character password and a 51-character password", () => {
        for (const new_password of ["1234567", "x".repeat(51)]) {
            const result = PasswordResetConfirmValidationSchema.safeParse(confirmInput({ new_password }));

            expect(result.success).toBe(false);
            expect(result.error?.issues.some((issue) => issue.path[0] === "new_password")).toBe(true);
        }
    });
});

describe("PasswordResetConfirmFormValidationSchema", () => {
    it("accepts matching passwords and keeps the code as a string", () => {
        const result = PasswordResetConfirmFormValidationSchema.safeParse({
            ...confirmInput({ code: "000123" }),
            confirm_password: "N3wPassword!",
        });

        expect(result.success).toBe(true);
        expect(result.data?.code).toBe("000123");
        expect(result.data?.confirm_password).toBe("N3wPassword!");
    });

    it("reports a password mismatch on the confirmation field", () => {
        const result = PasswordResetConfirmFormValidationSchema.safeParse({
            ...confirmInput(),
            confirm_password: "OtraPassword!",
        });

        expect(result.success).toBe(false);
        expect(
            result.error?.issues.find((issue) => issue.path[0] === "confirm_password")?.message,
        ).toBe("Las contraseñas no coinciden");
    });
});
