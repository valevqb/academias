import { HealthController } from "./health.controller";

describe("HealthController", () => {
  const controller = new HealthController();

  it("should return status ok and an ISO-8601 timestamp", () => {
    const result = controller.getHealth();
    expect(result.status).toBe("ok");
    expect(() => new Date(result.timestamp).toISOString()).not.toThrow();
    expect(new Date(result.timestamp).toISOString()).toBe(result.timestamp);
  });
});
