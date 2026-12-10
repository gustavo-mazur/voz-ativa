export async function geocodeAddress(
  endereco: string,
  municipio: { nome: string; estado: string },
): Promise<{ lat: number; lng: number } | null> {
  if (!endereco?.trim()) return null
  try {
    const query = `${endereco}, ${municipio.nome}, ${municipio.estado}, Brasil`
    // fallow-ignore-next-line
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`,
      {
        headers: {
          'User-Agent': 'VozAtivaApp/1.0',
        },
      },
    )
    const data = await res.json()
    if (Array.isArray(data) && data.length > 0 && data[0]?.lat && data[0]?.lon) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon),
      }
    }
  } catch (err) {
    console.error('[geocoding error]', err)
  }
  return null
}
