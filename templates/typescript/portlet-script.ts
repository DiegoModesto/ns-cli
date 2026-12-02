/**
 * @NApiVersion 2.1
 * @NScriptType Portlet
 * @NModuleScope SameAccount
 */

import * as log from 'N/log';
import type { EntryPoints } from 'N/types';

export const render: EntryPoints.Portlet.render = (params) => {
    const portlet = params.portlet;
    portlet.title = 'Portlet Title';
};
