# Reglas de Firebase: Probala (versión de prueba para otros sectores)

La demo (`Cuadraditos-VP/probala`) anota, **sin nombres**, cada celular que la prueba (`probala_visitas/{aparato}`)
y el sector de quien toca "¡La quiero para mi sector!" (`probala_quiero/{aparato}`). Escribe por REST sin iniciar
sesión, así que las reglas solo dejan esos campos y con tamaños chicos. Solo el admin lo lee (☰ → 📊 Probala) y lo borra.

Bloque para agregar dentro de `match /databases/{database}/documents { ... }`:

```
    // Probala: visitas y "la quiero para mi sector" (sin nombres). Cualquiera escribe lo suyo; solo el admin lee.
    match /probala_visitas/{id} {
      allow read, delete: if esAdmin();
      allow create, update: if id.matches('[a-z0-9]{16,40}')
        && request.resource.data.keys().hasOnly(['primera', 'ult', 'ab', 'pedidos', 'cambios', 'disp'])
        && request.resource.data.get('primera', 0) is int
        && request.resource.data.get('ult', 0) is int
        && request.resource.data.get('ab', 0) is int && request.resource.data.get('ab', 0) < 100000
        && request.resource.data.get('pedidos', 0) is int && request.resource.data.get('pedidos', 0) < 100000
        && request.resource.data.get('cambios', 0) is int && request.resource.data.get('cambios', 0) < 100000
        && request.resource.data.get('disp', '') is string && request.resource.data.get('disp', '').size() <= 40;
    }
    match /probala_quiero/{id} {
      allow read, delete: if esAdmin();
      allow create, update: if id.matches('[a-z0-9]{16,40}')
        && request.resource.data.keys().hasOnly(['sector', 't'])
        && request.resource.data.sector is string
        && request.resource.data.sector.size() > 0 && request.resource.data.sector.size() <= 60
        && request.resource.data.t is int;
    }
```
