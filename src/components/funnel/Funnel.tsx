"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { descarte, pasoContacto, preguntas } from "@/content/landing";
import { calificar, pasoTrasPreguntas } from "@/lib/calificacion";
import { enviarLead } from "@/lib/enviarLead";
import type { Contacto, ContactoForm, Respuestas, Utm } from "@/lib/lead";
import { trackPixel } from "@/lib/pixel";
import { browserStorage, captureUtm } from "@/lib/utm";
import { ContactStep } from "@/components/funnel/ContactStep";
import { DiscardScreen } from "@/components/funnel/DiscardScreen";
import { Encabezado } from "@/components/funnel/Encabezado";
import { QuestionStep } from "@/components/funnel/QuestionStep";
import { ScheduleStep } from "@/components/funnel/ScheduleStep";
import { BarraProgreso, Tarjeta } from "@/components/funnel/ui";

const PREGUNTAS = ["rol", "tamano", "proceso", "plazo"] as const;
type ClavePregunta = (typeof PREGUNTAS)[number];
type Paso = "contacto" | ClavePregunta | "agenda" | "no_es_para_ti" | "no_es_momento";

const SECUENCIA: Paso[] = ["contacto", ...PREGUNTAS, "agenda"];

const FORM_INICIAL: ContactoForm = {
  nombre: "",
  email: "",
  telefono: pasoContacto.campos.telefono.prefijo,
  empresa: "",
  aceptaPrivacidad: false,
  consentimientoMarketing: false,
};

export function Funnel() {
  const router = useRouter();
  const [paso, setPaso] = useState<Paso>("contacto");
  const [form, setForm] = useState<ContactoForm>(FORM_INICIAL);
  const [trampa, setTrampa] = useState("");
  const [contacto, setContacto] = useState<Contacto | null>(null);
  const [respuestas, setRespuestas] = useState<Respuestas>({});
  const [utm, setUtm] = useState<Utm | null>(null);
  const utmRef = useRef<Utm | null>(null);
  const raizRef = useRef<HTMLDivElement>(null);
  const primerRender = useRef(true);

  // UTM: se leen de la URL al entrar y se guardan 30 días.
  useEffect(() => {
    const storage = browserStorage();
    utmRef.current = storage
      ? captureUtm(window.location.search, storage)
      : null;
  }, []);

  // Al cambiar de pantalla: subir al inicio y llevar el foco al título del paso.
  useEffect(() => {
    if (primerRender.current) {
      primerRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    raizRef.current?.querySelector<HTMLElement>("[data-focus-target]")?.focus({ preventScroll: true });
  }, [paso]);

  const alEnviarContacto = (datos: Contacto) => {
    setContacto(datos);
    setUtm(utmRef.current);
    void enviarLead(
      {
        email: datos.email,
        paso: "contacto",
        nombre: datos.nombre,
        telefono: datos.telefono,
        empresa: datos.empresa,
        aceptaPrivacidad: true,
        consentimientoMarketing: datos.consentimientoMarketing,
        fechaConsentimiento: new Date().toISOString(),
        calificacion: "pendiente",
        utm: utmRef.current ?? undefined,
      },
      trampa,
    );
    if (!trampa) trackPixel("Lead");
    setPaso("rol");
  };

  const alResponder = (clave: ClavePregunta, valor: string) => {
    const nuevas = { ...respuestas, [clave]: valor } as Respuestas;
    setRespuestas(nuevas);
    const indice = PREGUNTAS.indexOf(clave);
    if (indice < PREGUNTAS.length - 1) {
      setPaso(PREGUNTAS[indice + 1]);
      return;
    }
    // Fin de las preguntas: se califica en el navegador y se actualiza el contacto.
    const resultado = calificar(nuevas);
    if (contacto) {
      void enviarLead(
        {
          email: contacto.email,
          paso: pasoTrasPreguntas(resultado),
          respuestas: nuevas,
          calificacion: resultado,
        },
        trampa,
      );
    }
    setPaso(resultado === "califica" ? "agenda" : resultado);
  };

  const alReservar = useCallback(() => {
    if (contacto) {
      void enviarLead({ email: contacto.email, paso: "agendado", calificacion: "califica" }, trampa);
    }
    if (!trampa) trackPixel("Schedule");
    router.push("/gracias");
  }, [contacto, trampa, router]);

  const atras = () => {
    const i = SECUENCIA.indexOf(paso);
    if (i > 0) setPaso(SECUENCIA[i - 1]);
  };

  const indiceProgreso = SECUENCIA.indexOf(paso);

  return (
    <div ref={raizRef} className="mx-auto max-w-xl px-4 pt-4 pb-10">
      {paso === "contacto" && <Encabezado />}
      <Tarjeta>
        {indiceProgreso >= 0 && <BarraProgreso actual={indiceProgreso + 1} total={SECUENCIA.length} />}

        {paso === "contacto" && (
          <ContactStep
            valores={form}
            onChange={setForm}
            trampa={trampa}
            onTrampa={setTrampa}
            onSubmit={alEnviarContacto}
          />
        )}

        {paso === "rol" && (
          <QuestionStep
            key="rol"
            pregunta={preguntas.rol}
            valor={respuestas.rol}
            onSelect={(v) => alResponder("rol", v)}
            onBack={atras}
          />
        )}
        {paso === "tamano" && (
          <QuestionStep
            key="tamano"
            pregunta={preguntas.tamano}
            valor={respuestas.tamano}
            onSelect={(v) => alResponder("tamano", v)}
            onBack={atras}
          />
        )}
        {paso === "proceso" && (
          <QuestionStep
            key="proceso"
            pregunta={preguntas.proceso}
            valor={respuestas.proceso}
            onSelect={(v) => alResponder("proceso", v)}
            onBack={atras}
          />
        )}
        {paso === "plazo" && (
          <QuestionStep
            key="plazo"
            pregunta={preguntas.plazo}
            valor={respuestas.plazo}
            onSelect={(v) => alResponder("plazo", v)}
            onBack={atras}
          />
        )}

        {paso === "agenda" && contacto && (
          <ScheduleStep
            nombre={contacto.nombre}
            email={contacto.email}
            utm={utm}
            onScheduled={alReservar}
            onBack={atras}
          />
        )}

        {paso === "no_es_para_ti" && <DiscardScreen {...descarte.noEsParaTi} />}
        {paso === "no_es_momento" && <DiscardScreen {...descarte.noEsMomento} />}
      </Tarjeta>
    </div>
  );
}
