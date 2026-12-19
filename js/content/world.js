'use strict';

// Build a read-only view once. Containment drives the place directory only.
// A session keeps its local offering while progress belongs to the activity.
const STARTING_LOCATION = 'gwendon';

function escapeContent(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function contributionRates(contributions) {
  const rates = field => Object.freeze(Object.fromEntries(contributions
    .filter(entry => entry[field] > 0)
    .map(entry => [entry.skill.id, entry[field]])));
  return { discovery: rates('discovery'), experience: rates('experience') };
}

function indexWorld(catalog) {
  const activities = Object.create(null);
  const children = new Map();
  const offerings = new Map();

  for (const { id, name, data } of catalog.list('activity')) {
    activities[id] = Object.freeze({
      id, name, description: data.description, duration: data.durationSeconds,
      staminaCost: data.staminaCost, exertion: data.exertion, fatigueTag: data.fatigueTag,
      familiarityFloor: data.familiarityFloor, requirement: data.requirement,
      effort: Object.freeze(Object.fromEntries(data.attributeEffort.map(a => [a.attribute, a.perMinute]))),
      ...contributionRates(data.contributions),
    });
  }

  for (const place of catalog.list('location')) {
    const parent = place.data.parent?.id;
    if (!children.has(parent)) children.set(parent, []);
    children.get(parent).push(place);
    for (const { id, activity, overrides } of place.data.offerings) {
      const base = activities[activity.id];
      offerings.set(id, Object.freeze({
        ...base, offeringId: id, locationId: place.id, location: place.name,
        duration: overrides?.durationSeconds ?? base.duration,
        staminaCost: overrides?.staminaCost ?? base.staminaCost,
        ...(overrides?.contributions ? contributionRates(overrides.contributions) : {}),
      }));
    }
  }
  for (const group of children.values()) {
    group.sort((a, b) => a.data.order - b.data.order);
    Object.freeze(group);
  }
  return Object.freeze({
    activities: Object.freeze(activities),
    location: id => catalog.get('location', id),
    children: id => children.get(id) ?? [],
    offering: id => offerings.get(id),
  });
}

const WORLD = indexWorld(SemitaeContent);
const ACTIONS = WORLD.activities;

function locationAvailable(c, place) {
  return !!place?.data.available && (!place.data.requirement || evaluateRequirement(c, place.data.requirement));
}

function offeringAvailable(c, action) {
  return !!action && locationAvailable(c, WORLD.location(action.locationId))
    && (!action.requirement || evaluateRequirement(c, action.requirement));
}
