export const DEBUG_TRIAGE = import.meta.env.VITE_DEBUG_TRIAGE === '1';

export function dlog(...args) {
  if (DEBUG_TRIAGE) console.debug('[triage]', ...args);
}

export function derror(...args) {
  if (DEBUG_TRIAGE) console.error('[triage]', ...args);
}

// Test utility for analytics
export async function addTestVisits(count = 5) {
    const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';
    
    try {
        // Create a test attendee
        const attendeeResponse = await fetch(`${API_BASE}/api/triage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: `Test User ${Date.now()}`,
                email: `test${Date.now()}@example.com`,
                company: 'Test Company',
                consent: true,
                reasons: ['discuss_issue', 'meet_csm', 'networking'],
                role: 'business_owner'
            })
        });
        
        const { data: { uniqueId } } = await attendeeResponse.json();
        dlog('Created test attendee:', uniqueId);
        
        // Add random visits
        const booths = [1, 2, 3, 4, 5, 6];
        const staff = ['John', 'Jane', 'Bob', 'Alice'];
        
        for (let i = 0; i < count; i++) {
            const randomBooth = booths[Math.floor(Math.random() * booths.length)];
            const randomStaff = staff[Math.floor(Math.random() * staff.length)];
            
            await fetch(`${API_BASE}/api/attendees/${uniqueId}/visit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    booth: randomBooth,
                    staff: randomStaff
                })
            });
            
            dlog(`Added visit to booth ${randomBooth} by ${randomStaff}`);
            
            // Add a small delay between visits
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        dlog(`Completed: Created attendee ${uniqueId} with ${count} random visits`);
        return uniqueId;
    } catch (error) {
        derror('Error adding test visits:', error);
        throw error;
    }
}

// Test utility for analytics verification
export async function verifyAnalytics() {
    const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';
    
    try {
        const response = await fetch(`${API_BASE}/api/reports/dashboard`);
        const data = await response.json();
        
        dlog('Analytics Verification:', {
            totalAttendees: data.data.totalAttendees,
            totalVisits: Object.values(data.data.boothVisits).reduce((a, b) => a + b, 0),
            visitsByDate: Object.keys(data.data.visitsByDate).length,
            boothsCovered: Object.keys(data.data.boothVisits).length
        });
        
        return data.data;
    } catch (error) {
        derror('Error verifying analytics:', error);
        throw error;
    }
}