export function mapDocument<T>(data: T): T {
  if (data === null || data === undefined) {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map(item => mapDocument(item)) as unknown as T;
  }

  if (typeof data === 'object') {
    if (data instanceof Date) {
      return data;
    }

    const obj = { ...data } as any;

    if (obj.id && !obj._id) {
      obj._id = obj.id;
    }

    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        obj[key] = mapDocument(obj[key]);
      }
    }

    return obj as T;
  }

  return data;
}
