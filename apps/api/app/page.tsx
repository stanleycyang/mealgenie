export default function Home() {
  return (
    <main style={{ fontFamily: 'system-ui', padding: '2rem' }}>
      <h1>🥗 MealGenie API</h1>
      <p>Backend API for the MealGenie mobile app.</p>
      <h2>Endpoints</h2>
      <ul>
        <li><code>POST /api/analyze</code> — Analyze meal photo with GPT-4o</li>
        <li><code>GET/POST /api/meals</code> — Meal log management</li>
        <li><code>GET /api/summary</code> — Daily nutrition summary</li>
        <li><code>GET/PUT /api/goals</code> — User goal management</li>
      </ul>
    </main>
  )
}
