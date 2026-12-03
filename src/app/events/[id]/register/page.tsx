import { events } from "@/data/events";
import { notFound } from "next/navigation";
import EventRegistrationForm from "@/components/EventRegistrationForm";
import DynamicEventResolver from "@/components/DynamicEventResolver";
import type { Metadata } from "next";

export function generateStaticParams() {
  return events.map((e) => ({ id: e.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const event = events.find((e) => e.id === id);
  if (!event) return { title: "Event Registration | CampusHub CMRIT" };
  return {
    title: `Register for ${event.title} | CampusHub CMRIT`,
    description: `Official CMRIT registration for ${event.title}. Register with USN, pay in INR if applicable, and receive your QR pass.`,
  };
}

export default async function EventRegisterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const event = events.find((e) => e.id === id);

  if (!event && !id.startsWith("custom-")) {
    notFound();
  }

  return (
    <section className="section-padding" style={{ minHeight: "calc(100vh - 72px)" }}>
      <div className="container">
        {event ? <EventRegistrationForm event={event} /> : <DynamicEventResolver eventId={id} mode="register" />}
      </div>
    </section>
  );
}
