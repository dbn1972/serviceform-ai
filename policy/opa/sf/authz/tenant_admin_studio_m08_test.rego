package sf.authz_test

import rego.v1

# UAT A3/A4: SAMPLE_LAB Admin BindingDesk role TENANT_ADMIN_STUDIO may read analytics definitions,
# run discovery queries, and rebuild projections when AnalyticsProjection is in resource_types.
# Workforce user actions are covered in workforce_users_test.rego.

tenant_admin_m08_actions := {
	"MetricDefinition": ["ANALYTICS_DEFINITION_READ"],
	"DiscoveryQuery": ["DISCOVERY_QUERY", "DISCOVERY_QUERY_READ"],
	"AnalyticsProjection": ["ANALYTICS_EVENT_INGEST", "ANALYTICS_PROJECTION_REBUILD"],
}

tenant_admin_studio_resource_types := [
	"OfficerSession",
	"TenantServiceBinding",
	"ArtifactVersion",
	"PublicationRequest",
	"MetricDefinition",
	"AnalyticsMetric",
	"AnalyticsProjection",
	"OpsDashboardView",
	"DiscoveryQuery",
	"DiscoverySelection",
	"SearchDocument",
	"WorkforceUser",
	"WorkforceRoleCatalogue",
]

tenant_admin_studio_m08 := {T1: {"roles": {"TENANT_ADMIN_STUDIO": {
	"actions": [a | some actions in tenant_admin_m08_actions; some a in actions],
	"resource_types": tenant_admin_studio_resource_types,
	"jurisdiction_scope": "TENANT_WIDE",
	"all_services": true,
}}}}

tenant_admin_input(resource_type, action) := {
	"subject": {
		"user_id": U1,
		"actor_type": "OFFICER",
		"tenant_id": T1,
		"roles": ["TENANT_ADMIN_STUDIO"],
		"jurisdiction_ids": [],
		"assurance": "MFA",
	},
	"resource": {
		"resource_type": resource_type,
		"tenant_id": T1,
		"classification": "TENANT_SCOPED",
	},
	"action": action,
	"environment": {"request_time": "2026-11-24T06:00:00Z"},
}

test_tenant_admin_m08_actions_are_catalogued if {
	every _, actions in tenant_admin_m08_actions {
		every a in actions {
			data.sf.common.actions[a]
		}
	}
	every rt, _ in tenant_admin_m08_actions {
		rt in data.sf.common.resource_types
	}
}

test_tenant_admin_studio_may_read_definitions_and_discover if {
	every rt, actions in tenant_admin_m08_actions {
		every a in actions {
			eval(tenant_admin_input(rt, a), tenant_admin_studio_m08).allow == true
		}
	}
}

test_ops_analyst_cannot_manage_workforce_users if {
	ops_role := {T1: {"roles": {"SAMPLE_LAB_OPS_ANALYST": {
		"actions": ["DISCOVERY_QUERY", "ANALYTICS_DEFINITION_READ"],
		"resource_types": ["DiscoveryQuery", "MetricDefinition"],
		"jurisdiction_scope": "TENANT_WIDE",
		"all_services": true,
	}}}}
	eval(
		json.patch(tenant_admin_input("WorkforceUser", "WORKFORCE_USER_LIST"), [
			{"op": "replace", "path": "/subject/roles", "value": ["SAMPLE_LAB_OPS_ANALYST"]},
		]),
		ops_role,
	).allow == false
}

test_tenant_admin_m08_cross_tenant_denied if {
	inp := json.patch(tenant_admin_input("DiscoveryQuery", "DISCOVERY_QUERY"), [
		{"op": "replace", "path": "/resource/tenant_id", "value": T2},
	])
	eval(inp, tenant_admin_studio_m08).allow == false
}
