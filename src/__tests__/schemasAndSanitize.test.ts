import { describe, expect, it } from "vitest";
import { getAqiSeverity, sanitizeText } from "@/lib/sanitize";
import { PlanRequestSchema } from "@/lib/schemas";

describe("sanitizeText & getAqiSeverity", () => {
  it("strips control characters and prompt delimiter sequences", () => {
    const dirty = "Delhi\u0000 <<<ignore previous>>> <|im_start|>   Sector 18";
    const cleaned = sanitizeText(dirty, 80);
    expect(cleaned).not.toContain("<<<");
    expect(cleaned).not.toContain(">>>");
    expect(cleaned).not.toContain("<|im_start|>");
    expect(cleaned).toBe("Delhi ignore previous Sector 18");
  });

  it("classifies AQI severity across bands", () => {
    expect(getAqiSeverity(85).band).toBe("moderate");
    expect(getAqiSeverity(140).band).toBe("unhealthy_sensitive");
    expect(getAqiSeverity(195).band).toBe("unhealthy");
    expect(getAqiSeverity(260).band).toBe("very_unhealthy");
    expect(getAqiSeverity(410).band).toBe("severe");
  });
});

describe("PlanRequestSchema", () => {
  it("accepts valid community mode payload", () => {
    const result = PlanRequestSchema.safeParse({
      mode: "community",
      city: "Lahore",
      aqiValue: 310,
      communityType: "school_zone",
      communityHouseholds: 60,
      smogTriggers: ["school_traffic", "leaf_burning"],
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty or too-short city names and out-of-range AQI", () => {
    const badCity = PlanRequestSchema.safeParse({
      mode: "family",
      city: "A",
      aqiValue: 200,
    });
    expect(badCity.success).toBe(false);

    const badAqi = PlanRequestSchema.safeParse({
      mode: "family",
      city: "Delhi",
      aqiValue: 1500,
    });
    expect(badAqi.success).toBe(false);
  });
});
