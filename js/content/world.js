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
  const learning = Object.freeze(Object.fromEntries(contributions.filter(e => e.learning)
    .map(e => [e.skill.id, e.learning])));
  return { discovery: rates('discovery'), experience: rates('experience'), learning };
}

function indexWorld(catalog) {
  const activities = Object.create(null);
  const children = new Map();
  const offerings = new Map();
  const atPlace = groupIndex(), byActivity = groupIndex(), bySkill = groupIndex();
  const activitySkills = groupIndex(), skillActivities = groupIndex(), offeringSkills = groupIndex();
  const locations = groupIndex(), availableActivities = groupIndex();

  for (const { id, name, data } of catalog.list('activity')) {
    for (const { skill, discovery, experience } of data.contributions) {
      if (!discovery && !experience) continue;
      activitySkills.add(id, catalog.get('skill', skill.id));
      skillActivities.add(skill.id, catalog.get('activity', id));
    }
    activities[id] = Object.freeze({
      id, name, selection: data.selection, inputs: data.inputs, output: data.output, successChance: data.successChance,
      wildlife: data.wildlife, feedback: data.feedback,
      products: Object.freeze(data.output ? [data.output, ...(data.additionalOutputs ?? [])] : []),
      description: data.description, duration: data.durationSeconds,
      manaCost: data.manaCost ?? 0, focusCost: data.focusCost ?? 0,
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
    const seen = new Set();
    for (const { id, activity, overrides } of place.data.offerings) {
      const base = activities[activity.id];
      offerings.set(id, Object.freeze({
        ...base, offeringId: id, locationId: place.id, location: place.name,
        duration: overrides?.durationSeconds ?? base.duration,
        staminaCost: overrides?.staminaCost ?? base.staminaCost,
        ...(overrides?.contributions ? contributionRates(overrides.contributions) : {}),
      }));
      const local = offerings.get(id);
      atPlace.add(place.id, local);
      byActivity.add(activity.id, local);
      if (!seen.has(activity.id)) {
        seen.add(activity.id);
        availableActivities.add(place.id, catalog.get('activity', activity.id));
        locations.add(activity.id, place);
      }
      for (const skill of new Set([...Object.keys(local.discovery), ...Object.keys(local.experience)])) {
        offeringSkills.add(id, catalog.get('skill', skill));
        bySkill.add(skill, local);
      }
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
    activitiesAt: availableActivities.finish(),
    locationsForActivity: locations.finish(),
    offeringsAt: atPlace.finish(),
    offeringsForActivity: byActivity.finish(),
    offeringsForSkill: bySkill.finish(),
    skillsForOffering: offeringSkills.finish(),
    skillsForActivity: activitySkills.finish(),
    activitiesForSkill: skillActivities.finish(),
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
