import * as componentService from "../services/component.service.js";

export const createComponent = async (req, res, next) => {
  try {
    const component = await componentService.createComponent(
      req.params.projectId,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Component created successfully",
      data: component,
    });
  } catch (error) {
    next(error);
  }
};

export const getProjectComponents = async (req, res, next) => {
  try {
    const components =
      await componentService.getProjectComponents(
        req.params.projectId
      );

    res.status(200).json({
      success: true,
      data: components,
    });
  } catch (error) {
    next(error);
  }
};

export const getComponent = async (req, res, next) => {
  try {
    const component = await componentService.getComponentById(
      req.params.componentId
    );

    res.status(200).json({
      success: true,
      data: component,
    });
  } catch (error) {
    next(error);
  }
};

export const updateComponent = async (req, res, next) => {
  try {
    const component = await componentService.updateComponent(
      req.params.componentId,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Component updated successfully",
      data: component,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteComponent = async (req, res, next) => {
  try {
    const result = await componentService.deleteComponent(
      req.params.componentId
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};