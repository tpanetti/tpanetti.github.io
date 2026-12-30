// WebQuake SV.js, selected physics routines. GPL v2.
SV={};
SV.ClipVelocity = function(vec, normal, out, overbounce)
{
	var backoff = (vec[0] * normal[0] + vec[1] * normal[1] + vec[2] * normal[2]) * overbounce;

	out[0] = vec[0] - normal[0] * backoff;
	if ((out[0] > -0.1) && (out[0] < 0.1))
		out[0] = 0.0;
	out[1] = vec[1] - normal[1] * backoff;
	if ((out[1] > -0.1) && (out[1] < 0.1))
		out[1] = 0.0;
	out[2] = vec[2] - normal[2] * backoff;
	if ((out[2] > -0.1) && (out[2] < 0.1))
		out[2] = 0.0;
};

SV.FlyMove = function(ent, time)
{
	var bumpcount;
	var numplanes = 0;
	var dir, d;
	var planes = [], plane;
	var primal_velocity = ED.Vector(ent, PR.entvars.velocity);
	var original_velocity = ED.Vector(ent, PR.entvars.velocity);
	var new_velocity = [];
	var i, j;
	var trace;
	var end = [];
	var time_left = time;
	var blocked = 0;
	for (bumpcount = 0; bumpcount <= 3; ++bumpcount)
	{
		if ((ent.v_float[PR.entvars.velocity] === 0.0) &&
			(ent.v_float[PR.entvars.velocity1] === 0.0) &&
			(ent.v_float[PR.entvars.velocity2] === 0.0))
			break;
		end[0] = ent.v_float[PR.entvars.origin] + time_left * ent.v_float[PR.entvars.velocity];
		end[1] = ent.v_float[PR.entvars.origin1] + time_left * ent.v_float[PR.entvars.velocity1];
		end[2] = ent.v_float[PR.entvars.origin2] + time_left * ent.v_float[PR.entvars.velocity2];
		trace = SV.Move(ED.Vector(ent, PR.entvars.origin), ED.Vector(ent, PR.entvars.mins), ED.Vector(ent, PR.entvars.maxs), end, 0, ent);
		if (trace.allsolid === true)
		{
			ED.SetVector(ent, PR.entvars.velocity, Vec.origin);
			return 3;
		}
		if (trace.fraction > 0.0)
		{
			ED.SetVector(ent, PR.entvars.origin, trace.endpos);
			original_velocity = ED.Vector(ent, PR.entvars.velocity);
			numplanes = 0;
			if (trace.fraction === 1.0)
				break;
		}
		if (trace.ent == null)
			Sys.Error('SV.FlyMove: !trace.ent');
		if (trace.plane.normal[2] > 0.7)
		{
			blocked |= 1;
			if (trace.ent.v_float[PR.entvars.solid] === SV.solid.bsp)
			{
				ent.v_float[PR.entvars.flags] |= SV.fl.onground;
				ent.v_int[PR.entvars.groundentity] = trace.ent.num;
			}
		}
		else if (trace.plane.normal[2] === 0.0)
		{
			blocked |= 2;
			SV.steptrace = trace;
		}
		SV.Impact(ent, trace.ent);
		if (ent.free === true)
			break;
		time_left -= time_left * trace.fraction;
		if (numplanes >= 5)
		{
			ED.SetVector(ent, PR.entvars.velocity, Vec.origin);
			return 3;
		}
		planes[numplanes++] = [trace.plane.normal[0], trace.plane.normal[1], trace.plane.normal[2]];
		for (i = 0; i < numplanes; ++i)
		{
			SV.ClipVelocity(original_velocity, planes[i], new_velocity, 1.0);
			for (j = 0; j < numplanes; ++j)
			{
				if (j !== i)
				{
					plane = planes[j];
					if ((new_velocity[0] * plane[0] + new_velocity[1] * plane[1] + new_velocity[2] * plane[2]) < 0.0)
						break;
				}
			}
			if (j === numplanes)
				break;
		}
		if (i !== numplanes)
			ED.SetVector(ent, PR.entvars.velocity, new_velocity);
		else
		{
			if (numplanes !== 2)
			{
				ED.SetVector(ent, PR.entvars.velocity, Vec.origin);
				return 7;
			}
			dir = Vec.CrossProduct(planes[0], planes[1]);
			d = dir[0] * ent.v_float[PR.entvars.velocity] +
				dir[1] * ent.v_float[PR.entvars.velocity1] +
				dir[2] * ent.v_float[PR.entvars.velocity2];
			ent.v_float[PR.entvars.velocity] = dir[0] * d;
			ent.v_float[PR.entvars.velocity1] = dir[1] * d;
			ent.v_float[PR.entvars.velocity2] = dir[2] * d;
		}
		if ((ent.v_float[PR.entvars.velocity] * primal_velocity[0] +
			ent.v_float[PR.entvars.velocity1] * primal_velocity[1] +
			ent.v_float[PR.entvars.velocity2] * primal_velocity[2]) <= 0.0)
		{
			ED.SetVector(ent, PR.entvars.velocity, Vec.origin);
			return blocked;
		}
	}
	return blocked;
};
SV.Accelerate = function(wishvel, air)
{
	var ent = SV.player;
	var wishdir = [wishvel[0], wishvel[1], wishvel[2]];
	var wishspeed = Vec.Normalize(wishdir);
	if ((air === true) && (wishspeed > 30.0))
		wishspeed = 30.0;
	var addspeed = wishspeed - (ent.v_float[PR.entvars.velocity] * wishdir[0]
		+ ent.v_float[PR.entvars.velocity1] * wishdir[1]
		+ ent.v_float[PR.entvars.velocity2] * wishdir[2]
	);
	if (addspeed <= 0.0)
		return;
	var accelspeed = SV.accelerate.value * Host.frametime * wishspeed;
	if (accelspeed > addspeed)
		accelspeed = addspeed;
	ent.v_float[PR.entvars.velocity] += accelspeed * wishdir[0];
	ent.v_float[PR.entvars.velocity1] += accelspeed * wishdir[1];
	ent.v_float[PR.entvars.velocity2] += accelspeed * wishdir[2];
};
SV.HullPointContents = function(hull, num, p)
{
	var d, node, plane;
	for (; num >= 0; )
	{
		if ((num < hull.firstclipnode) || (num > hull.lastclipnode))
			Sys.Error('SV.HullPointContents: bad node number');
		node = hull.clipnodes[num];
		plane = hull.planes[node.planenum];
		if (plane.type <= 2)
			d = p[plane.type] - plane.dist;
		else
			d = plane.normal[0] * p[0] + plane.normal[1] * p[1] + plane.normal[2] * p[2] - plane.dist;
		if (d >= 0.0)
			num = node.children[0];
		else
			num = node.children[1];
	}
	return num;
};

SV.RecursiveHullCheck = function(hull, num, p1f, p2f, p1, p2, trace)
{
	if (num < 0)
	{
		if (num !== Mod.contents.solid)
		{
			trace.allsolid = false;
			if (num === Mod.contents.empty)
				trace.inopen = true;
			else
				trace.inwater = true;
		}
		else
			trace.startsolid = true;
		return true;
	}

	if ((num < hull.firstclipnode) || (num > hull.lastclipnode))
		Sys.Error('SV.RecursiveHullCheck: bad node number');

	var node = hull.clipnodes[num];
	var plane = hull.planes[node.planenum];
	var t1, t2;

	if (plane.type <= 2)
	{
		t1 = p1[plane.type] - plane.dist;
		t2 = p2[plane.type] - plane.dist;
	}
	else
	{
		t1 = plane.normal[0] * p1[0] + plane.normal[1] * p1[1] + plane.normal[2] * p1[2] - plane.dist;
		t2 = plane.normal[0] * p2[0] + plane.normal[1] * p2[1] + plane.normal[2] * p2[2] - plane.dist;
	}

	if ((t1 >= 0.0) && (t2 >= 0.0))
		return SV.RecursiveHullCheck(hull, node.children[0], p1f, p2f, p1, p2, trace);
	if ((t1 < 0.0) && (t2 < 0.0))
		return SV.RecursiveHullCheck(hull, node.children[1], p1f, p2f, p1, p2, trace);

	var frac = (t1 + (t1 < 0.0 ? 0.03125 : -0.03125)) / (t1 - t2);
	if (frac < 0.0)
		frac = 0.0;
	else if (frac > 1.0)
		frac = 1.0;

	var midf = p1f + (p2f - p1f) * frac;
	var mid = [
		p1[0] + frac * (p2[0] - p1[0]),
		p1[1] + frac * (p2[1] - p1[1]),
		p1[2] + frac * (p2[2] - p1[2])
	];
	var side = t1 < 0.0 ? 1 : 0;

	if (SV.RecursiveHullCheck(hull, node.children[side], p1f, midf, p1, mid, trace) !== true)
		return;

	if (SV.HullPointContents(hull, node.children[1 - side], mid) !== Mod.contents.solid)
		return SV.RecursiveHullCheck(hull, node.children[1 - side], midf, p2f, mid, p2, trace);

	if (trace.allsolid === true)
		return;

	if (side === 0)
	{
		trace.plane.normal = [plane.normal[0], plane.normal[1], plane.normal[2]];
		trace.plane.dist = plane.dist;
	}
	else
	{
		trace.plane.normal = [-plane.normal[0], -plane.normal[1], -plane.normal[2]];
		trace.plane.dist = -plane.dist;
	}

	while (SV.HullPointContents(hull, hull.firstclipnode, mid) === Mod.contents.solid)
	{
		frac -= 0.1;
		if (frac < 0.0)
		{
			trace.fraction = midf;
			trace.endpos = [mid[0], mid[1], mid[2]];
			Con.DPrint('backup past 0\n');
			return;
		}
		midf = p1f + (p2f - p1f) * frac;
		mid[0] = p1[0] + frac * (p2[0] - p1[0]);
		mid[1] = p1[1] + frac * (p2[1] - p1[1]);
		mid[2] = p1[2] + frac * (p2[2] - p1[2]);
	}

	trace.fraction = midf;
	trace.endpos = [mid[0], mid[1], mid[2]];
};
