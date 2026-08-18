import { createClient } from '@supabase/supabase-js';

const url = 'https://tccgahdfsbjuobnjwgno.supabase.co';
const serviceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRjY2dhaGRmc2JqdW9ibmp3Z25vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4NjYyNTExOSwiZXhwIjoyMTAyMjAxMTE5fQ.OJUyjgUEBgmNogjIlWixN6_FW00z95WcoU4Q61twGqE';
const supabase = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });

async function main() {
  // Restore original + test more values
  const orderId = 'e9c31a93-0853-4776-9051-1e670e201b12';
  await supabase.from('orders').update({ delivery_type: 'LAB_PICKUP' }).eq('id', orderId);
  
  const moreValues = ['HOSTEL_DELIVERY', 'PICKUP', 'DOOR_DELIVERY', 'EXPRESS', 'STANDARD'];
  for (const val of moreValues) {
    const { error } = await supabase.from('orders').update({ delivery_type: val }).eq('id', orderId);
    if (error) {
      console.log(`delivery_type='${val}': ❌`);
    } else {
      console.log(`delivery_type='${val}': ✅`);
      await supabase.from('orders').update({ delivery_type: 'LAB_PICKUP' }).eq('id', orderId);
    }
  }

  // Instead, let's use a separate TEXT column for is_delivered flag
  // What if we store it as a boolean column?
  console.log('\n--- Checking if we can add a text/boolean column via insert trick ---');
  const { error: colErr } = await supabase.from('orders').update({ is_delivered: true } as any).eq('id', orderId);
  console.log('is_delivered bool:', colErr ? `❌ ${colErr.message}` : '✅');
  
  const { error: notesErr } = await supabase.from('orders').update({ notes: 'DELIVERED' } as any).eq('id', orderId);
  console.log('notes:', notesErr ? `❌ ${notesErr.message}` : '✅');
}

main();
