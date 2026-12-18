import { objectId, createInput, toggleInput, approveInput, outcomeInput, parse } from '../validators/release.validator.js';
export function createReleaseController(service) {
    const handler = (fn, status = 200) => async (req, res, next) => { try { res.status(status).json({ data: await fn(req) }); } catch (e) { next(e); } };
    const pid = req => parse(objectId, req.params.projectId), rid = req => parse(objectId, req.params.releaseId);
    return {
        create: handler(req => service.create({ ...parse(createInput, req.body), projectId: pid(req) }), 201),
        list: handler(req => service.list(pid(req))), get: handler(req => service.get(rid(req))),
        toggle: handler(req => service.toggle(rid(req), req.params.itemId, parse(toggleInput, req.body).completed)),
        approve: handler(req => service.approve(rid(req), parse(approveInput, req.body ?? {}).overrideReason)),
        outcome: handler(req => service.outcome(rid(req), parse(outcomeInput, req.body).status)),
    };
}
