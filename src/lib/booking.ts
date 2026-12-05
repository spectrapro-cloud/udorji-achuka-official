import 'server-only';
import { supabaseRequest } from '@/lib/supabase';

export type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  eventType: string;
  eventDate: string;
  location: string;
  message: string;
  createdAt: string;
  status: 'new' | 'read';
};

type BookingRow = {
  id: string; name: string; email: string; phone: string;
  event_type: string; event_date: string; location: string;
  message: string; created_at: string; status: 'new' | 'read';
};

function fromRow(row: BookingRow): Enquiry {
  return {
    id: row.id, name: row.name, email: row.email, phone: row.phone,
    eventType: row.event_type, eventDate: row.event_date, location: row.location,
    message: row.message, createdAt: row.created_at, status: row.status,
  };
}

export async function listEnquiries(): Promise<Enquiry[]> {
  const response = await supabaseRequest('booking_enquiries?select=*&order=created_at.desc&limit=500');
  const rows = await response.json() as BookingRow[];
  return rows.map(fromRow);
}

export async function addEnquiry(item: Omit<Enquiry, 'id' | 'createdAt' | 'status'>) {
  const response = await supabaseRequest('booking_enquiries?select=id', {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({
      name: item.name, email: item.email, phone: item.phone,
      event_type: item.eventType, event_date: item.eventDate,
      location: item.location, message: item.message,
    }),
  });
  const rows = await response.json() as Array<{ id: string }>;
  if (!rows[0]?.id) throw new Error('Supabase did not return the saved enquiry ID.');
  return rows[0].id;
}
