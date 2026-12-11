(function bootstrapSumeBackend() {
  const BACKEND_STORAGE_KEYS = {
    surveys: 'sume_surveys',
  };

  const HOTSPOT_RADIUS_KM = 0.5;

  function initialize() {
    migrateSurveyResponses();
  }

  function getAllResponses() {
    return getStoredResponses();
  }

  function getTopLocations(limit = 3) {
    return getLocationClusters(limit);
  }

  function getStats() {
    const responses = getStoredResponses();
    const categoryCounts = countValues(responses.map((response) => response.category));
    const rankedCategories = Object.entries(categoryCounts).sort((left, right) => right[1] - left[1]);

    return {
      totalUsers: responses.length,
      mostCommonCategory: rankedCategories[0]?.[0] || 'none',
      mostSelectedAreas: getTopLocations(3),
    };
  }

  function getLocationClusters(limit) {
    const allPoints = getStoredResponses().flatMap((response) => response.selectedLocations);
    if (!allPoints.length) {
      return [];
    }

    const clusters = clusterPointsByRadius(allPoints, HOTSPOT_RADIUS_KM)
      .map((cluster) => ({
        place: summarizeClusterPlace(cluster.points),
        count: cluster.points.length,
        center: averagePoint(cluster.points),
        points: cluster.points,
      }))
      .sort((left, right) => right.count - left.count);

    if (typeof limit === 'number' && limit > 0) {
      return clusters.slice(0, limit);
    }

    return clusters;
  }

  function migrateSurveyResponses() {
    const responses = readJson(BACKEND_STORAGE_KEYS.surveys, []);
    if (!Array.isArray(responses)) {
      writeJson(BACKEND_STORAGE_KEYS.surveys, []);
      return;
    }

    const normalized = responses.map((response) => normalizeSurveyResponse(response));
    writeJson(BACKEND_STORAGE_KEYS.surveys, normalized);
  }

  function getStoredResponses() {
    const responses = readJson(BACKEND_STORAGE_KEYS.surveys, []);
    return Array.isArray(responses) ? responses.map((response) => normalizeSurveyResponse(response)) : [];
  }

  function normalizeSurveyResponse(data) {
    const timestamp = String(data?.timestamp || data?.createdAt || new Date().toISOString());
    const user = {
      name: String(data?.user?.name || data?.name || '').trim() || 'Anonymous',
      email: String(data?.user?.email || data?.email || '').trim(),
      category: String(data?.user?.category || data?.category || '').trim(),
      ageRange: String(data?.user?.ageRange || data?.ageRange || '').trim(),
    };

    const answers = {
      bikeUsage: String(data?.answers?.bikeUsage || data?.bikeUsage || '').trim(),
      ridePrice: String(data?.answers?.ridePrice || data?.ridePrice || '').trim(),
      bikePreference: String(data?.answers?.bikePreference || data?.bikePreference || '').trim(),
      equipment: normalizeEquipment(data?.answers?.equipment || data?.equipment || []),
      purpose: String(data?.answers?.purpose || data?.purpose || '').trim(),
      replaceTransport: String(data?.answers?.replaceTransport || data?.replaceTransport || '').trim(),
      betaTester: Boolean(data?.answers?.betaTester ?? data?.betaTester),
      receiveUpdates: Boolean(data?.answers?.receiveUpdates ?? data?.receiveUpdates),
      suggestion: String(data?.answers?.suggestion || data?.suggestion || '').trim(),
    };

    const selectedLocations = normalizeLocations(data?.selectedLocations || data?.selectedPoints || []);

    return {
      id: String(data?.id || `survey-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`),
      timestamp,
      createdAt: timestamp,
      user,
      answers,
      selectedLocations,
      selectedPoints: selectedLocations,
      name: user.name,
      email: user.email,
      category: user.category,
      ageRange: user.ageRange,
      bikeUsage: answers.bikeUsage,
      ridePrice: answers.ridePrice,
      bikePreference: answers.bikePreference,
      equipment: answers.equipment,
      purpose: answers.purpose,
      replaceTransport: answers.replaceTransport,
      betaTester: answers.betaTester,
      receiveUpdates: answers.receiveUpdates,
      suggestion: answers.suggestion,
    };
  }

  function normalizeEquipment(items) {
    return Array.isArray(items)
      ? items
          .map((item) => String(item || '').trim())
          .filter(Boolean)
      : [];
  }

  function normalizeLocations(points) {
    return (Array.isArray(points) ? points : [])
      .map((point) => ({
        lat: Number(point?.lat),
        lng: Number(point?.lng),
        place: normalizePlaceName(point?.place),
      }))
      .filter((point) => Number.isFinite(point.lat) && Number.isFinite(point.lng));
  }

  function normalizePlaceName(place) {
    return typeof place === 'string' && place.trim() ? place.trim() : 'Unknown';
  }

  function summarizeClusterPlace(points) {
    const counts = countValues(points.map((point) => normalizePlaceName(point.place)));
    const ranked = Object.entries(counts)
      .sort((left, right) => {
        if (right[1] !== left[1]) {
          return right[1] - left[1];
        }
        if (left[0] === 'Unknown') {
          return 1;
        }
        if (right[0] === 'Unknown') {
          return -1;
        }
        return left[0].localeCompare(right[0]);
      });

    return ranked[0]?.[0] || 'Unknown';
  }

  function clusterPointsByRadius(points, radiusKm) {
    const clusters = [];

    points.forEach((point) => {
      let match = null;
      let bestDistance = Number.POSITIVE_INFINITY;

      clusters.forEach((cluster) => {
        const distance = haversineDistanceKm(point, cluster.center);
        if (distance <= radiusKm && distance < bestDistance) {
          match = cluster;
          bestDistance = distance;
        }
      });

      if (!match) {
        clusters.push({
          points: [point],
          center: { lat: point.lat, lng: point.lng },
        });
        return;
      }

      match.points.push(point);
      match.center = averagePoint(match.points);
    });

    return mergeNearbyClusters(clusters, radiusKm);
  }

  function mergeNearbyClusters(clusters, radiusKm) {
    const merged = clusters.map((cluster) => ({
      points: [...cluster.points],
      center: { ...cluster.center },
    }));

    let changed = true;
    while (changed) {
      changed = false;

      for (let outerIndex = 0; outerIndex < merged.length; outerIndex += 1) {
        for (let innerIndex = outerIndex + 1; innerIndex < merged.length; innerIndex += 1) {
          if (haversineDistanceKm(merged[outerIndex].center, merged[innerIndex].center) > radiusKm) {
            continue;
          }

          merged[outerIndex].points.push(...merged[innerIndex].points);
          merged[outerIndex].center = averagePoint(merged[outerIndex].points);
          merged.splice(innerIndex, 1);
          changed = true;
          break;
        }

        if (changed) {
          break;
        }
      }
    }

    return merged;
  }

  function averagePoint(points) {
    const totals = points.reduce(
      (accumulator, point) => {
        accumulator.lat += point.lat;
        accumulator.lng += point.lng;
        return accumulator;
      },
      { lat: 0, lng: 0 }
    );

    return {
      lat: totals.lat / points.length,
      lng: totals.lng / points.length,
    };
  }

  function haversineDistanceKm(left, right) {
    const earthRadiusKm = 6371;
    const deltaLat = degreesToRadians(right.lat - left.lat);
    const deltaLng = degreesToRadians(right.lng - left.lng);
    const latitudeA = degreesToRadians(left.lat);
    const latitudeB = degreesToRadians(right.lat);

    const a =
      Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
      Math.cos(latitudeA) * Math.cos(latitudeB) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return earthRadiusKm * c;
  }

  function degreesToRadians(value) {
    return (value * Math.PI) / 180;
  }

  function countValues(values) {
    return values.reduce((accumulator, value) => {
      const key = value || 'none';
      accumulator[key] = (accumulator[key] || 0) + 1;
      return accumulator;
    }, {});
  }

  function readJson(key, fallback) {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  window.SumeBackend = {
    initialize,
    isSurveyIntakeOpen: () => false,
    submitSurvey: () => ({ ok: false, code: 'survey_closed' }),
    getAllResponses,
    getTopLocations,
    getLocationClusters,
    getStats,
    // Keep the prototype dashboards closed until their Auth/MFA and RLS cutover.
    getAdminCredentials: () => [],
    addAdminCredential: () => ({ ok: false }),
    authenticateAdmin: () => false,
    isAdminSessionActive: () => false,
    isOwnerSessionActive: () => false,
    setAdminSession: () => {},
    clearSession: () => {},
  };
})();
