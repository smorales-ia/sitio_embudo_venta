"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { pasoCelular } from "@/content/landing";
import {
  flujoDe,
  leadDeLasPreguntas,
  leadDelAgendado,
  leadDelCelular,
  leadDelContacto,
  pasoTrasPlazo,
  secuenciaDe,
  type RespuestasFlujo,
} from "@/lib/embudo";
import { rutaGracias } from "@/lib/calendly";
import { enviarLead } from "@/lib/enviarLead";
import type { Contacto, ContactoForm, Oferta, Utm } from "@/lib/lead";
import { trackPixel } from "@/lib/pixel";
import { browserStorage, captureUtm } from "@/lib/utm";
import { CelularStep } from "@/components/funnel/CelularStep";
import { ContactStep } from "@/components/funnel/ContactStep";
import { DiscardScreen } from "@/components/funnel/DiscardScreen";
import { Encabezado } from "@/components/funnel/Encabezado";
import { QuestionStep } from "@/components/funnel/QuestionStep";
import { ScheduleStep } from "@/components/funnel/ScheduleStep";
import { BarraProgreso, Tarjeta } from "@/components/funnel/ui";

const FORM_INICIAL: ContactoForm = {
  nombre: "",
  email: "",
  empresa: "",
  aceptaPrivacidad: false,
  consentimientoMarketing: false,
};

interface Props {
  /** Oferta del embudo (Spec RF-46); sin ella, el Diagnóstico de /empezar. */
  oferta?: Oferta;
}

export function Funnel({ oferta }: Props = {}) {
  const router = useRouter();
  const flujo = flujoDe(oferta);
  const orden = secuenciaDe(flujo);
  const claves = flujo.preguntas.map((p) => p.id);
  const [paso, setPaso] = useState<string>("contacto");
  const [form, setForm] = useState<ContactoForm>(FORM_INICIAL);
  const [trampa, setTrampa] = useState("");
  const [celular, setCelular] = useState<string>(pasoCelular.prefijo);
  const [contacto, setContacto] = useState<Contacto | null>(null);
  const [respuestas, setRespuestas] = useState<RespuestasFlujo>({});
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
    void enviarLead(leadDelContacto(datos, new Date().toISOString(), utmRef.current, flujo.oferta), trampa);
    if (!trampa) trackPixel("Lead");
    setPaso(claves[0]);
  };

  const alResponder = (clave: string, valor: string) => {
    const nuevas: RespuestasFlujo = { ...respuestas, [clave]: valor };
    setRespuestas(nuevas);
    const indice = claves.indexOf(clave);
    if (indice < claves.length - 1) {
      setPaso(claves[indice + 1]);
      return;
    }
    // Fin de las preguntas: se califica en el navegador y se actualiza el contacto.
    const resultado = flujo.calificar(nuevas);
    if (contacto) {
      void enviarLead(leadDeLasPreguntas(contacto.email, nuevas, resultado, flujo.oferta), trampa);
    }
    // Quien califica pasa por el celular; quien es descartado va directo a su pantalla.
    setPaso(pasoTrasPlazo(resultado));
  };

  // 4.ª llamada (Spec RF-24): sale en segundo plano y la persona sigue a la agenda aunque falle.
  const alEnviarCelular = (telefono: string) => {
    if (contacto) {
      void enviarLead(leadDelCelular(contacto.email, telefono, flujo.oferta), trampa);
    }
    setPaso("agenda");
  };

  const alReservar = useCallback(() => {
    if (contacto) {
      void enviarLead(leadDelAgendado(contacto.email, flujoDe(oferta).oferta), trampa);
    }
    if (!trampa) trackPixel("Schedule");
    router.push(rutaGracias(oferta));
  }, [contacto, trampa, router, oferta]);

  const atras = () => {
    const i = orden.indexOf(paso);
    if (i > 0) setPaso(orden[i - 1]);
  };

  const indiceProgreso = orden.indexOf(paso);
  const pregunta = flujo.preguntas.find((p) => p.id === paso);

  return (
    <div ref={raizRef} className="mx-auto max-w-xl px-4 pt-4 pb-10">
      {paso === "contacto" && <Encabezado oferta={flujo.encabezado} />}
      <Tarjeta>
        {indiceProgreso >= 0 && <BarraProgreso actual={indiceProgreso + 1} total={orden.length} />}

        {paso === "contacto" && (
          <ContactStep
            valores={form}
            onChange={setForm}
            trampa={trampa}
            onTrampa={setTrampa}
            onSubmit={alEnviarContacto}
            etiquetaEmpresa={flujo.etiquetaEmpresa}
          />
        )}

        {pregunta && (
          <QuestionStep
            key={pregunta.id}
            pregunta={pregunta}
            valor={respuestas[pregunta.id]}
            onSelect={(v) => alResponder(pregunta.id, v)}
            onBack={atras}
          />
        )}

        {paso === "celular" && (
          <CelularStep valor={celular} onChange={setCelular} onSubmit={alEnviarCelular} onBack={atras} />
        )}

        {paso === "agenda" && contacto && (
          <ScheduleStep
            nombre={contacto.nombre}
            email={contacto.email}
            utm={utm}
            onScheduled={alReservar}
            onBack={atras}
            oferta={oferta}
          />
        )}

        {paso === "no_es_para_ti" && <DiscardScreen {...flujo.descarte.noEsParaTi} />}
        {paso === "no_es_momento" && <DiscardScreen {...flujo.descarte.noEsMomento} />}
      </Tarjeta>
    </div>
  );
}
