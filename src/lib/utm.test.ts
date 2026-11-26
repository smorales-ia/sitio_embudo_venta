import { beforeEach, describe, expect, it } from "vitest";
import {
  UTM_STORAGE_KEY,
  UTM_TTL_MS,
  captureUtm,
  loadUtm,
  parseUtm,
  saveUtm,
  utmToParams,
} from "@/lib/utm";

class MemoriaStorage {
  datos = new Map<string, string>();
  getItem(k: string) {
    return this.datos.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.datos.set(k, v);
  }
  removeItem(k: string) {
    this.datos.delete(k);
  }
}

const AHORA = Date.UTC(2026, 10, 25);

describe("parseUtm", () => {
  it("lee los 4 parámetros UTM", () => {
    expect(
      parseUtm("?utm_source=instagram&utm_medium=bio&utm_campaign=diagnostico&utm_content=video-07&x=1"),
    ).toEqual({ source: "instagram", medium: "bio", campaign: "diagnostico", content: "video-07" });
  });

  it("ignora vacíos y devuelve null si no hay UTM", () => {
    expect(parseUtm("?utm_source=&foo=bar")).toBeNull();
    expect(parseUtm("")).toBeNull();
  });

  it("incluye solo los que vienen", () => {
    expect(parseUtm("?utm_source=ig")).toEqual({ source: "ig" });
  });
});

describe("guardar y cargar UTM (30 días)", () => {
  let storage: MemoriaStorage;
  beforeEach(() => {
    storage = new MemoriaStorage();
  });

  it("guarda y recupera dentro del plazo", () => {
    saveUtm({ source: "ig" }, storage, AHORA);
    expect(loadUtm(storage, AHORA + UTM_TTL_MS - 1)).toEqual({ source: "ig" });
  });

  it("expira a los 30 días y limpia el almacenamiento", () => {
    saveUtm({ source: "ig" }, storage, AHORA);
    expect(loadUtm(storage, AHORA + UTM_TTL_MS)).toBeNull();
    expect(storage.getItem(UTM_STORAGE_KEY)).toBeNull();
  });

  it("tolera datos corruptos", () => {
    storage.setItem(UTM_STORAGE_KEY, "{no-json");
    expect(loadUtm(storage, AHORA)).toBeNull();
  });

  it("captureUtm: los UTM de la URL reemplazan a los guardados", () => {
    saveUtm({ source: "viejo" }, storage, AHORA);
    expect(captureUtm("?utm_source=nuevo", storage, AHORA + 1000)).toEqual({ source: "nuevo" });
    expect(loadUtm(storage, AHORA + 2000)).toEqual({ source: "nuevo" });
  });

  it("captureUtm: sin UTM en la URL usa los guardados", () => {
    saveUtm({ source: "ig", content: "v1" }, storage, AHORA);
    expect(captureUtm("", storage, AHORA + 1000)).toEqual({ source: "ig", content: "v1" });
  });

  it("no falla si el almacenamiento está bloqueado", () => {
    const bloqueado = {
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => {
        throw new Error("bloqueado");
      },
      removeItem: () => {},
    };
    expect(captureUtm("?utm_source=ig", bloqueado, AHORA)).toEqual({ source: "ig" });
    expect(loadUtm(bloqueado, AHORA)).toBeNull();
  });
});

describe("utmToParams", () => {
  it("convierte a utm_*", () => {
    expect(utmToParams({ source: "ig", content: "v1" })).toEqual({ utm_source: "ig", utm_content: "v1" });
    expect(utmToParams(null)).toEqual({});
  });
});
